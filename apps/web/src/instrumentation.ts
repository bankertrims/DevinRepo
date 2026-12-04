import { getNextAuthSecret } from "@/lib/auth-secret";
import { trustedProxyHops } from "@/lib/trusted-proxy";

// Next 14 only logs register() errors and keeps serving 500s, so exit explicitly.
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    getNextAuthSecret();
    trustedProxyHops();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
