import { test, expect } from "@playwright/test";
import { USERS } from "./helpers";
import {
  beginLoginAttempt,
  clientIp,
  GLOBAL_MAX_FAILURES,
  loginSucceeded,
  trustedProxyHops,
} from "../src/lib/login-throttle";

test.describe("clientIp", () => {
  const h = (xff: string) => new Headers({ "x-forwarded-for": xff });

  test("ignores X-Forwarded-For when no proxy is trusted", () => {
    expect(clientIp(h("203.0.113.7"), 0)).toBeNull();
    expect(clientIp(h("203.0.113.7, 198.51.100.2"), 0)).toBeNull();
  });

  test("takes the entry the trusted hop count from the right", () => {
    expect(clientIp(h("6.6.6.6, 203.0.113.7"), 1)).toBe("203.0.113.7");
    expect(clientIp(h("6.6.6.6, 203.0.113.7, 10.0.0.5"), 2)).toBe("203.0.113.7");
    expect(clientIp({ "x-forwarded-for": "6.6.6.6, 2001:db8::1" }, 1)).toBe("2001:db8::1");
  });

  test("returns null when the chain is shorter than the hop count or not an IP", () => {
    expect(clientIp(h("203.0.113.7"), 2)).toBeNull();
    expect(clientIp(h("6.6.6.6, not-an-ip"), 1)).toBeNull();
    expect(clientIp(new Headers(), 1)).toBeNull();
  });

  test("TRUSTED_PROXY_HOPS defaults to 0 and rejects invalid values", () => {
    const prev = process.env.TRUSTED_PROXY_HOPS;
    try {
      delete process.env.TRUSTED_PROXY_HOPS;
      expect(trustedProxyHops()).toBe(0);
      process.env.TRUSTED_PROXY_HOPS = "2";
      expect(trustedProxyHops()).toBe(2);
      process.env.TRUSTED_PROXY_HOPS = "-1";
      expect(() => trustedProxyHops()).toThrow(/TRUSTED_PROXY_HOPS/);
    } finally {
      if (prev === undefined) delete process.env.TRUSTED_PROXY_HOPS;
      else process.env.TRUSTED_PROXY_HOPS = prev;
    }
  });
});

test("global failure budget stops sprays that rotate emails and IPs", () => {
  for (let i = 0; i < GLOBAL_MAX_FAILURES; i++) {
    expect(beginLoginAttempt(`spray-${i}@example.test`, `198.51.100.${i % 250}`)).toBe(true);
  }
  expect(beginLoginAttempt("spray-next@example.test", "203.0.113.99")).toBe(false);
  expect(beginLoginAttempt("spray-next@example.test", null)).toBe(false);
  // A successful sign-in refunds its own up-front charge.
  loginSucceeded("spray-0@example.test", "198.51.100.0");
  expect(beginLoginAttempt("spray-next@example.test", null)).toBe(true);
});

test("forged X-Forwarded-For neither bypasses nor redirects the IP limit", async ({ request }) => {
  const victimIp = "203.0.113.7";
  const attempt = async (email: string, password: string, xff: string) => {
    const { csrfToken } = await (await request.get("/api/auth/csrf")).json();
    const res = await request.post("/api/auth/callback/credentials", {
      form: { csrfToken, email, password, json: "true" },
      headers: { "x-forwarded-for": xff },
    });
    const { url } = (await res.json()) as { url: string };
    return url;
  };
  // 21 failures from one client, each claiming the victim's IP: with no trusted
  // proxy the header is ignored, so the victim's IP is not locked out.
  for (let i = 0; i < 21; i++) {
    expect(await attempt(`nobody-${i}@example.test`, "wrong-password", victimIp)).toContain("error=");
  }
  expect(await attempt(USERS.admin.email, USERS.admin.password, victimIp)).not.toContain("error=");
});
