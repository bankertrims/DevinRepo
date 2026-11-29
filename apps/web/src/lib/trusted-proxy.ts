// Edge-safe (no Node APIs) so instrumentation can validate it at boot.
/**
 * Number of reverse proxies in front of the app that append the client address
 * to X-Forwarded-For. 0 (default) means the app is exposed directly, so the
 * header is client-controlled and never trusted.
 */
export function trustedProxyHops(): number {
  const raw = process.env.TRUSTED_PROXY_HOPS?.trim();
  if (!raw) return 0;
  if (!/^\d+$/.test(raw)) {
    throw new Error(`TRUSTED_PROXY_HOPS must be a non-negative integer, got "${raw}".`);
  }
  return Number(raw);
}
