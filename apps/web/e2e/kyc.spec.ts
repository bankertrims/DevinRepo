import { test, expect } from "@playwright/test";
import { signIn, sql, expectAuditRow, USERS } from "./helpers";

test("queue filters by status", async ({ page }) => {
  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/kyc");
  await page.getByRole("combobox").first().selectOption("escalated");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  const badges = page.locator("tbody td", { hasText: "escalated" });
  expect(await badges.count()).toBeGreaterThan(0);
});

test("reviewer claims, notes, and approves a case — fully audited", async ({ page }) => {
  const client = sql();
  const target = await client`
    select id from kyc_cases
    where status = 'pending' and assigned_reviewer_id is null
    order by created_at limit 1`;
  expect(target.length).toBe(1);
  const caseId = target[0].id as string;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto(`/kyc/${caseId}`);

  // Reviewers claim unassigned cases; there is no reassignment picker.
  await expect(page.getByRole("button", { name: /claim this case/i })).toBeVisible();
  await page.getByRole("button", { name: /claim this case/i }).click();
  await expect(page.getByRole("button", { name: /^approve$/i })).toBeVisible();

  await page.getByPlaceholder(/add a note/i).fill("E2E verification note");
  await page.getByRole("button", { name: /add note/i }).click();
  await expect(page.getByText("E2E verification note").first()).toBeVisible();

  await page.getByRole("button", { name: /^approve$/i }).click();
  await expect(page.locator("span.capitalize", { hasText: /^approved$/ }).first()).toBeVisible();

  const client2 = sql();
  const assigned = await expectAuditRow(client2, "kyc.case.assigned", caseId, USERS.reviewer.email);
  expect(assigned.after.assignedReviewerId).toBeTruthy();
  const approved = await expectAuditRow(client2, "kyc.case.approved", caseId, USERS.reviewer.email);
  expect(approved.before.status).toBe("pending");
  expect(approved.after.status).toBe("approved");
  await expectAuditRow(client2, "kyc.case.note_added", caseId, USERS.reviewer.email);
  await client2.end();
});

test("reviewer sees no action controls on cases assigned to others", async ({ page }) => {
  const client = sql();
  const rows = await client`
    select c.id from kyc_cases c join users u on u.id = c.assigned_reviewer_id
    where c.status = 'pending' and u.email <> ${USERS.reviewer.email}
    limit 1`;
  await client.end();
  test.skip(rows.length === 0, "no seeded case assigned to another reviewer");
  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto(`/kyc/${rows[0].id}`);
  await expect(page.getByText("Review actions")).toHaveCount(0);
  await expect(page.getByPlaceholder(/add a note/i)).toHaveCount(0);
});
