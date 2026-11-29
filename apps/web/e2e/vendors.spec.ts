import { test, expect } from "@playwright/test";
import { signIn, sql, expectAuditRow, USERS } from "./helpers";

test("stat cards match the database", async ({ page }) => {
  const client = sql();
  const [stats] = await client`
    select
      count(*) filter (where status = 'pending')::int as pending,
      count(*)::int as total
    from vendors`;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/vendors");
  await expect(page.getByText(String(stats.pending)).first()).toBeVisible();
  await expect(page.getByText(String(stats.total)).first()).toBeVisible();
});

test("viewer is read-only on vendors", async ({ page }) => {
  await signIn(page, USERS.viewer.email, USERS.viewer.password);

  await page.goto("/vendors");
  await expect(page.getByRole("button", { name: /^approve$/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^reject$/i })).toHaveCount(0);

  const client = sql();
  const target = await client`
    select id from vendors where status = 'pending' order by created_at desc limit 1`;
  await client.end();
  await page.goto(`/vendors/${target[0].id}`);
  await expect(page.getByText(/review actions/i)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /add note/i })).toHaveCount(0);
});

test("approve is audited and the double-approve guard holds", async ({ page }) => {
  const client = sql();
  const target = await client`
    select id, name from vendors where status = 'pending' order by created_at desc limit 1`;
  expect(target.length).toBe(1);
  const vendorId = target[0].id as string;
  const vendorName = target[0].name as string;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  // a second tab opens the detail page while the vendor is still pending, so
  // its decision buttons stay live after the first approval lands elsewhere
  const staleTab = await page.context().newPage();
  await staleTab.goto(`/vendors/${vendorId}`);
  await expect(staleTab.getByRole("button", { name: /^approve$/i })).toBeVisible();

  await page.goto("/vendors");
  const row = page.locator("tbody tr", { hasText: vendorName }).first();
  await row.getByRole("button", { name: /^approve$/i }).click();
  await expect(row.getByRole("button", { name: /^approve$/i })).toHaveCount(0);

  // the stale tab's approve is rejected server-side and writes no audit row
  await staleTab.getByRole("button", { name: /^approve$/i }).click();
  await expect(staleTab.getByText(/already decided/i)).toBeVisible();
  await staleTab.close();

  const client2 = sql();
  const audit = await expectAuditRow(client2, "vendor.approved", vendorId, USERS.reviewer.email);
  expect(audit.before.status).toBe("pending");
  expect(audit.after.status).toBe("approved");
  const count = await client2`
    select count(*)::int as n from audit_logs
    where action = 'vendor.approved' and entity_id = ${vendorId}`;
  expect(count[0].n).toBe(1);
  const [vendor] = await client2`select status from vendors where id = ${vendorId}`;
  expect(vendor.status).toBe("approved");
  await client2.end();
});

test("adding a note is audited with its before-state", async ({ page }) => {
  const client = sql();
  const target = await client`
    select id, notes from vendors where status = 'pending' order by created_at desc limit 1`;
  expect(target.length).toBe(1);
  const vendorId = target[0].id as string;
  const priorNotes = target[0].notes as string | null;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto(`/vendors/${vendorId}`);

  const note = "Verified references.\u2028Reviewer checklist:\n\nTax documents checked.";
  await page.getByPlaceholder(/onboarding note/i).fill(note);
  await page.getByRole("button", { name: /add note/i }).click();
  const noteBody = page.locator("ul li p.whitespace-pre-wrap").filter({ hasText: "Verified references." }).last();
  await expect(noteBody).toBeVisible();
  await page.reload();
  expect(await noteBody.textContent()).toBe(note);

  const client2 = sql();
  const audit = await expectAuditRow(client2, "vendor.note_added", vendorId, USERS.reviewer.email);
  expect(audit.before.notes).toBe(priorNotes);
  expect(audit.after.note).toBe(note);
  await client2.end();
});

test("reject from the detail page is audited", async ({ page }) => {
  const client = sql();
  const target = await client`
    select id from vendors where status = 'pending' order by created_at desc limit 1`;
  expect(target.length).toBe(1);
  const vendorId = target[0].id as string;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto(`/vendors/${vendorId}`);

  await page.getByRole("button", { name: /^reject$/i }).click();
  await expect(page.getByText(/^rejected$/i).first()).toBeVisible();

  const client2 = sql();
  const audit = await expectAuditRow(client2, "vendor.rejected", vendorId, USERS.reviewer.email);
  expect(audit.before.status).toBe("pending");
  expect(audit.after.status).toBe("rejected");
  await client2.end();
});
