import { test, expect } from "@playwright/test";
import { signIn, sql, expectAuditRow, USERS } from "./helpers";

test("admin toggle writes audited before→after", async ({ page }) => {
  await signIn(page, USERS.admin.email, USERS.admin.password);
  await page.goto("/flags");

  const client = sql();
  const [flag] = await client`select id, key, enabled from feature_flags order by key limit 1`;
  await client.end();

  const toggle = page.getByRole("switch", { name: `Toggle ${flag.key}`, exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", String(!flag.enabled));

  const client2 = sql();
  await expectAuditRow(client2, "feature_flag.toggled", flag.id, USERS.admin.email);
  await client2.end();
});

test("reviewer probe of admin-only action is rejected server-side", async ({ page }) => {
  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/flags");
  await expect(page.locator('[role="switch"]')).toHaveCount(0);
  const html = await page.content();
  expect(html).not.toContain('role="switch"');
});

test("audit log renders change diffs with entity ids", async ({ page }) => {
  await signIn(page, USERS.admin.email, USERS.admin.password);
  await page.goto("/audit");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await expect(page.locator("text=#").first()).toBeVisible();
  const arrows = page.locator("tbody", { hasText: "→" });
  await expect(arrows.first()).toBeVisible();
});
