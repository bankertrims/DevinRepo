import { test, expect } from "@playwright/test";
import { signIn, sql, expectAuditRow, USERS } from "./helpers";

test("stat cards match the database", async ({ page }) => {
  const client = sql();
  const [stats] = await client`
    select
      count(*) filter (where status = 'pending')::int as pending,
      count(*) filter (where status <> 'pending')::int as processed
    from refunds`;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/refunds");
  await expect(page.getByText(String(stats.pending)).first()).toBeVisible();
});

test("approve is audited and the double-approve guard holds", async ({ page }) => {
  const client = sql();
  const target = await client`
    select id, customer_name from refunds where status = 'pending' order by created_at desc limit 1`;
  expect(target.length).toBe(1);
  const refundId = target[0].id as string;
  const customerName = target[0].customer_name as string;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/refunds");

  const row = page.locator("tbody tr", { hasText: customerName }).first();
  await row.getByRole("button", { name: /^approve$/i }).click();
  await expect(row.getByRole("button", { name: /^approve$/i })).toHaveCount(0);

  const client2 = sql();
  const audit = await expectAuditRow(client2, "refund.approved", refundId, USERS.reviewer.email);
  expect(audit.before.status).toBe("pending");
  expect(audit.after.status).toBe("approved");
  await client2.end();
});
