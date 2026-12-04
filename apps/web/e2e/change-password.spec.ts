import { test, expect, type Page } from "@playwright/test";
import bcrypt from "bcryptjs";
import { expectAuditRow, signIn, sql } from "./helpers";

const PASSWORD = "throttle-pass-123";
const NEW_PASSWORD = "brand-new-password-1";

// Dedicated user per test so lockouts don't bleed into other specs.
async function withUser(fn: (db: ReturnType<typeof sql>, id: string, email: string, hash: string) => Promise<void>) {
  const db = sql();
  const email = `throttle-${Date.now()}@demo.dev`;
  const hash = bcrypt.hashSync(PASSWORD, 10);
  const [{ id }] = await db`
    insert into users (email, name, password_hash, role)
    values (${email}, 'Throttle Test', ${hash}, 'viewer') returning id`;
  try {
    await fn(db, id, email, hash);
  } finally {
    await db`delete from audit_logs where actor_id = ${id}`;
    await db`delete from users where id = ${id}`;
    await db.end();
  }
}

async function attempt(page: Page, current: string) {
  await page.goto("/change-password");
  await page.getByLabel("Current password").fill(current);
  await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Confirm new password").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: /save new password/i }).click();
}

test("change-password current-password check is rate limited", async ({ page }) => {
  await withUser(async (db, id, email, hash) => {
    await signIn(page, email, PASSWORD);

    for (let i = 0; i < 5; i++) {
      await attempt(page, `wrong-guess-${i}`);
      await expect(page.getByText("Current password is incorrect")).toBeVisible();
    }

    await attempt(page, "wrong-guess-5");
    await expect(page.getByText(/too many attempts/i)).toBeVisible();
    await expect(page.getByText("Current password is incorrect")).toHaveCount(0);

    // The correct password is refused too until the lockout ends.
    await attempt(page, PASSWORD);
    await expect(page.getByText(/too many attempts/i)).toBeVisible();

    const [row] = await db`select password_hash from users where id = ${id}`;
    expect(row.password_hash).toBe(hash);
    const audits = await db`
      select 1 from audit_logs where action = 'user.password_rotated' and entity_id = ${id}`;
    expect(audits.length).toBe(0);
  });
});

test("failed anonymous sign-ins don't block the owner from rotating", async ({ page, browser }) => {
  await withUser(async (db, id, email, hash) => {
    await signIn(page, email, PASSWORD);

    const anon = await browser.newContext();
    const anonPage = await anon.newPage();
    for (let i = 0; i < 6; i++) {
      await anonPage.goto("/signin");
      await anonPage.getByLabel(/email/i).fill(email);
      await anonPage.getByLabel(/password/i).fill(`wrong-guess-${i}`);
      await anonPage.getByRole("button", { name: /sign in/i }).click();
      await expect(anonPage.getByText(/invalid|incorrect|error/i).first()).toBeVisible();
    }
    await anon.close();

    await attempt(page, PASSWORD);
    await expect(page).toHaveURL(/\/signin/);
    const [row] = await db`select password_hash from users where id = ${id}`;
    expect(row.password_hash).not.toBe(hash);
    await expectAuditRow(db, "user.password_rotated", id, email);
  });
});
