const MIN_SECRET_BYTES = 32;

// Values that have been published in this repo and must never sign real sessions.
const KNOWN_PUBLIC_SECRETS = new Set(["dev-secret-change-me"]);

// Edge-safe (no Node APIs) so both middleware and server code can use it.
export function getNextAuthSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "NEXTAUTH_SECRET is not set. Generate one with `openssl rand -base64 32` and put it in apps/web/.env.local.",
    );
  }
  if (KNOWN_PUBLIC_SECRETS.has(secret)) {
    throw new Error(
      "NEXTAUTH_SECRET is set to the publicly known example value. Generate a new one with `openssl rand -base64 32`.",
    );
  }
  if (new TextEncoder().encode(secret).length < MIN_SECRET_BYTES) {
    throw new Error(
      `NEXTAUTH_SECRET must be at least ${MIN_SECRET_BYTES} bytes. Generate one with \`openssl rand -base64 32\`.`,
    );
  }
  return secret;
}
