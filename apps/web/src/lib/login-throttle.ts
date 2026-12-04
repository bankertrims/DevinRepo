import { isIP } from "node:net";
import { trustedProxyHops } from "./trusted-proxy";

export { trustedProxyHops };

// In-memory failed-login limiter. Single-process only; swap the Map for a
// shared store (e.g. Redis/Postgres) if the console runs on multiple instances.

type Entry = { failures: number; windowStart: number; lastFailure: number; lockedUntil: number; lockouts: number };

const WINDOW_MS = 60_000;
const EMAIL_MAX_FAILURES = 5;
const IP_MAX_FAILURES = 20;
const BASE_LOCKOUT_MS = 60_000;
const MAX_LOCKOUT_MS = 15 * 60_000;
const MAX_ENTRIES = 50_000;
// Caps failures across all keys, so rotating emails or IPs cannot remove the limit.
export const GLOBAL_MAX_FAILURES = 100;

// bcrypt (cost 10, same as seeded hashes) of a random value nobody knows.
export const DUMMY_PASSWORD_HASH = "$2a$10$dY4q4FKCxOD62vnJW7Z.rOhzeh3PdQdMNCCVkefIv3IL.uq9dj/r6";

const entries = new Map<string, Entry>();
const globalBudget = { failures: 0, windowStart: 0 };

function globalBudgetSpent(now: number) {
  if (now - globalBudget.windowStart > WINDOW_MS) {
    globalBudget.failures = 0;
    globalBudget.windowStart = now;
  }
  return globalBudget.failures >= GLOBAL_MAX_FAILURES;
}

function limitFor(key: string) {
  return key.startsWith("ip:") ? IP_MAX_FAILURES : EMAIL_MAX_FAILURES;
}

function current(e: Entry, now: number) {
  if (now - e.windowStart > WINDOW_MS) {
    e.failures = 0;
    e.windowStart = now;
  }
  return e;
}

// Makes room for a new entry without ever dropping an active lockout or a key
// in `keep`: expired/idle entries go first, then the oldest unlocked ones.
function makeRoom(now: number, keep: string[]): boolean {
  if (entries.size < MAX_ENTRIES) return true;
  entries.forEach((e, key) => {
    if (e.lockedUntil <= now && now - e.windowStart > WINDOW_MS) entries.delete(key);
  });
  if (entries.size < MAX_ENTRIES) return true;
  for (const [key, e] of Array.from(entries)) {
    if (e.lockedUntil <= now && !keep.includes(key)) {
      entries.delete(key);
      return true;
    }
  }
  return false;
}

/** True if the key is locked; trips a lockout once the window's failure budget is spent. */
function isLocked(key: string, now: number) {
  const e = entries.get(key);
  if (!e) return false;
  if (e.lockedUntil > now) return true;
  // Check the spent budget before the window rollover clears it, so a burst
  // that reaches the limit still trips the lockout even when the next attempt
  // lands after the window expired.
  if (e.failures < limitFor(key)) {
    current(e, now);
    return false;
  }
  // The lockout runs from the failure that spent the budget, not from this retry.
  e.lockedUntil = e.lastFailure + Math.min(BASE_LOCKOUT_MS * 2 ** e.lockouts, MAX_LOCKOUT_MS);
  e.lockouts += 1;
  e.failures = 0;
  e.windowStart = now;
  return e.lockedUntil > now;
}

function keys(email: string, ip: string | null) {
  return ip ? [`email:${email}`, `ip:${ip}`] : [`email:${email}`];
}

/**
 * Call before any DB lookup or password check. Returns false if the email or
 * IP is locked out, the global failure budget is spent, or the limiter is
 * saturated with active lockouts.
 * Otherwise the attempt is counted as a failure up front, so concurrent
 * guesses cannot slip past the limit; call `loginSucceeded` once the password
 * matches to take it back.
 */
export function beginLoginAttempt(email: string, ip: string | null): boolean {
  const now = Date.now();
  const ks = keys(email, ip);
  if (globalBudgetSpent(now)) return false;
  if (ks.some((k) => isLocked(k, now))) return false;
  for (const k of ks) {
    if (!entries.has(k)) {
      if (!makeRoom(now, ks)) return false;
      entries.set(k, { failures: 0, windowStart: now, lastFailure: now, lockedUntil: 0, lockouts: 0 });
    }
  }
  for (const k of ks) {
    const e = current(entries.get(k)!, now);
    e.failures += 1;
    e.lastFailure = now;
  }
  globalBudget.failures += 1;
  return true;
}

export function loginSucceeded(email: string, ip: string | null) {
  entries.delete(`email:${email}`);
  if (globalBudget.failures > 0) globalBudget.failures -= 1;
  const e = ip ? entries.get(`ip:${ip}`) : undefined;
  if (!e) return;
  if (e.failures > 0) e.failures -= 1;
  // A valid sign-in proves a legitimate user is on this IP (often a shared
  // office NAT): release any lockout tripped by in-flight attempts so other
  // users behind it are not stranded.
  e.lockedUntil = 0;
  e.lockouts = 0;
}

export function clientIp(headers: unknown, hops = trustedProxyHops()): string | null {
  if (hops <= 0) return null;
  const get = (name: string): string | null => {
    if (!headers) return null;
    if (typeof (headers as Headers).get === "function") return (headers as Headers).get(name);
    const v = (headers as Record<string, string | string[] | undefined>)[name];
    return Array.isArray(v) ? v.join(",") : v ?? null;
  };
  // Next.js only sets x-forwarded-for when absent, so everything left of what
  // the trusted proxies appended is client-supplied. Each trusted proxy appends
  // its peer, so the client is the entry `hops` positions from the right.
  const chain = get("x-forwarded-for")?.split(",").map((h) => h.trim()) ?? [];
  const ip = chain[chain.length - hops];
  return ip && isIP(ip) ? ip : null;
}
