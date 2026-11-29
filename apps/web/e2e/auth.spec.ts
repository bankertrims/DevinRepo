import { test, expect } from "@playwright/test";
import { signIn, USERS } from "./helpers";

test("unauthenticated users are redirected to signin", async ({ page }) => {
  await page.goto("/kyc");
  await expect(page).toHaveURL(/\/signin/);
});

test("wrong password is rejected", async ({ page }) => {
  await page.goto("/signin");
  await page.getByLabel(/email/i).fill(USERS.admin.email);
  await page.getByLabel(/password/i).fill("wrong-password");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/signin/);
  await expect(page.getByText(/invalid|incorrect|error/i).first()).toBeVisible();
});

for (const [role, creds] of Object.entries(USERS)) {
  test(`sign-in works for role ${role}`, async ({ page }) => {
    await signIn(page, creds.email, creds.password);
    await expect(page.getByRole("button", { name: /sign out/i })).toBeVisible();
  });
}

test("viewer is read-only across all apps", async ({ page }) => {
  await signIn(page, USERS.viewer.email, USERS.viewer.password);

  await page.goto("/flags");
  await expect(page.getByText(/read-only/i).first()).toBeVisible();
  await expect(page.locator('[role="switch"]')).toHaveCount(0);

  await page.goto("/refunds");
  await page.getByLabel("Filter by Status").selectOption("pending");
  await page.locator("tbody tr").first().getByRole("button").click();
  await expect(page.getByRole("region", { name: "Refund decision" })).toContainText("Selected");
  await expect(page.getByRole("button", { name: /^approve$/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^deny$/i })).toHaveCount(0);
});
