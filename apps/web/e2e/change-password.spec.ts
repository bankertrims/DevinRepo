import { test, expect } from "@playwright/test";
import bcrypt from "bcryptjs";
import { signIn, sql } from "./helpers";

test("change-password current-password check shares the sign-in throttle", async ({ page, browser }) => {
  // Dedicated user so the lockout doesn't bleed into other specs.
  const db = sql();
  const email = `throttle-${Date.now()}@demo.dev`;
  const password = "throttle-pass-123";
  const hash = bcrypt.hashSync(password, 10);
  const [{ id }] = await db`
    insert into users (email, name, password_hash, role)
    values (${email}, 'Throttle Test', ${hash}, 'viewer') returning id`;

  try {
    await signIn(page, email, password);

    const attempt = async (current: string) => {
      await page.goto("/change-password");
      await page.getByLabel("Current password").fill(current);
      await page.getByLabel("New password", { exact: true }).fill("brand-new-password-1");
      await page.getByLabel("Confirm new password").fill("brand-new-password-1");
      await page.getByRole("button", { name: /save new password/i }).click();
    };

    for (let i = 0; i < 5; i++) {
      await attempt(`wrong-guess-${i}`);
      await expect(page.getByText("Current password is incorrect")).toBeVisible();
    }

    await attempt("wrong-guess-5");
    await expect(page.getByText(/too many attempts/i)).toBeVisible();
    await expect(page.getByText("Current password is incorrect")).toHaveCount(0);

    // The correct password is refused too until the lockout ends.
    await attempt(password);
    await expect(page.getByText(/too many attempts/i)).toBeVisible();

    // Sign-in shares the same budget, so it is locked out as well.
    const fresh = await browser.newContext();
    const signInPage = await fresh.newPage();
    await signInPage.goto("/signin");
    await signInPage.getByLabel(/email/i).fill(email);
    await signInPage.getByLabel(/password/i).fill(password);
    await signInPage.getByRole("button", { name: /sign in/i }).click();
    await expect(signInPage.getByText(/invalid|incorrect|error/i).first()).toBeVisible();
    await expect(signInPage).toHaveURL(/\/signin/);
    await fresh.close();

    const [row] = await db`select password_hash from users where id = ${id}`;
    expect(row.password_hash).toBe(hash);
    const audits = await db`
      select 1 from audit_logs where action = 'user.password_rotated' and entity_id = ${id}`;
    expect(audits.length).toBe(0);
  } finally {
    await db`delete from audit_logs where actor_id = ${id}`;
    await db`delete from users where id = ${id}`;
    await db.end();
  }
});
