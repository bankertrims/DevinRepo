// In-memory failed-login limiter. Single-process only; swap the Map for a
// shared store (e.g. Redis/Postgres) if the console runs on multiple instances.

type Entry = { failures: number; windowStart: number; lockedUntil: number; lockouts: number };

const WINDOW_MS = 60_000;
const EMAIL_MAX_FAILURES = 5;
const IP_MAX_FAILURES = 20;
const BASE_LOCKOUT_MS = 60_000;
const MAX_LOCKOUT_MS = 15 * 60_000;
const MAX_ENTRIES = 10_000;

// bcrypt (cost 10, same as seeded hashes) of a random value nobody knows.
export const DUMMY_PASSWORD_HASH = "$2a$10$dY4q4FKCxOD62vnJW7Z.rOhzeh3PdQdMNCCVkefIv3IL.uq9dj/r6";

const entries = new Map<string, Entry>();

function limitFor(key: string) {
  return key.startsWith("ip:") ? IP_MAX_FAILURES : EMAIL_MAX_FAILURES;
}

function prune(now: number) {
  if (entries.size < MAX_ENTRIES) return;
  entries.forEach((e, key) => {
    if (e.lockedUntil <= now && now - e.windowStart > WINDOW_MS) entries.delete(key);
  });
  // Still full after dropping stale entries: evict oldest (Map keeps insertion order).
  const it = entries.keys();
  while (entries.size >= MAX_ENTRIES) entries.delete(it.next().value as string);
}

function isLocked(key: string, now: number) {
  const e = entries.get(key);
  return !!e && e.lockedUntil > now;
}

function recordFailure(key: string, now: number) {
  let e = entries.get(key);
  if (!e) {
    prune(now);
    e = { failures: 0, windowStart: now, lockedUntil: 0, lockouts: 0 };
    entries.set(key, e);
  }
  if (now - e.windowStart > WINDOW_MS) {
    e.failures = 0;
    e.windowStart = now;
  }
  e.failures += 1;
  if (e.failures >= limitFor(key)) {
    e.lockedUntil = now + Math.min(BASE_LOCKOUT_MS * 2 ** e.lockouts, MAX_LOCKOUT_MS);
    e.lockouts += 1;
    e.failures = 0;
    e.windowStart = now;
  }
}

function keys(email: string, ip: string | null) {
  return ip ? [`email:${email}`, `ip:${ip}`] : [`email:${email}`];
}

/**
 * Call before any DB lookup or password check. Returns false if the email or
 * IP is locked out. Otherwise the attempt is counted as a failure up front, so
 * concurrent guesses cannot slip past the limit; call `loginSucceeded` to
 * clear the email's counter once the password matches.
 */
export function beginLoginAttempt(email: string, ip: string | null): boolean {
  const now = Date.now();
  const ks = keys(email, ip);
  if (ks.some((k) => isLocked(k, now))) return false;
  ks.forEach((k) => recordFailure(k, now));
  return true;
}

export function loginSucceeded(email: string) {
  entries.delete(`email:${email}`);
}

export function clientIp(headers: unknown): string | null {
  const get = (name: string): string | null => {
    if (!headers) return null;
    if (typeof (headers as Headers).get === "function") return (headers as Headers).get(name);
    const v = (headers as Record<string, string | string[] | undefined>)[name];
    return Array.isArray(v) ? v[0] ?? null : v ?? null;
  };
  // Next.js sets x-forwarded-for to the socket address only when absent, and proxies
  // append to it, so the last hop is the one the client cannot forge.
  const hops = get("x-forwarded-for")?.split(",") ?? [];
  return hops[hops.length - 1]?.trim() || null;
}
