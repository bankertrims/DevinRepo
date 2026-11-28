import { test, expect } from "@playwright/test";
import { signIn, sql, expectAuditRow, USERS } from "./helpers";

test("stat cards match the database", async ({ page }) => {
  const client = sql();
  const [stats] = await client`
    select
      count(*)::int as total,
      count(*) filter (where status = 'assigned')::int as assigned,
      count(*) filter (where status = 'available')::int as available
    from assets`;
  await client.end();

  await signIn(page, USERS.viewer.email, USERS.viewer.password);
  await page.goto("/assets");
  // Bind each number to its card label — a label/value swap must fail.
  const card = (label: string) =>
    page.locator("div.rounded-xl.border", {
      has: page.locator(`p.uppercase:text-is("${label}")`),
    });
  // Exact whole-element match: substring matching would accept a displayed
  // "18" for a database count of "8".
  await expect(card("Total assets").getByText(String(stats.total), { exact: true })).toBeVisible();
  await expect(card("Assigned").getByText(String(stats.assigned), { exact: true })).toBeVisible();
  await expect(card("Available").getByText(String(stats.available), { exact: true })).toBeVisible();
});

test("type filter narrows the inventory table", async ({ page }) => {
  await signIn(page, USERS.viewer.email, USERS.viewer.password);
  await page.goto("/assets");
  await page.getByRole("combobox").first().selectOption("laptop");
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  for (let i = 0; i < (await rows.count()); i++) {
    await expect(rows.nth(i)).toContainText("Laptop");
  }
});

test("whitespace-only assignee is dropped without breaking the page", async ({ page }) => {
  const client = sql();
  const target = await client`
    select id, serial_number from assets
    where status = 'available' order by created_at desc limit 1`;
  expect(target.length).toBe(1);
  const assetId = target[0].id as string;
  const serial = target[0].serial_number as string;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/assets");
  await page.getByPlaceholder(/search/i).fill(serial);

  const row = page.locator("tbody tr", { hasText: serial }).first();
  // Spaces pass the browser's `required` check; the server must drop it
  // silently — no mutation, no error screen, form unchanged.
  await row.getByPlaceholder(/assign to/i).fill("   ");
  // Prove the server actually received and processed the action (HTTP 200);
  // otherwise the zero-write assertions below would be vacuous.
  const responsePromise = page.waitForResponse(
    (r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/assets",
  );
  await row.getByRole("button", { name: /^assign$/i }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  await expect(row.getByPlaceholder(/assign to/i)).toBeVisible();
  await expect(row).toContainText("Available");

  const client2 = sql();
  const unchanged = await client2`select status, assigned_to from assets where id = ${assetId}`;
  expect(unchanged[0].status).toBe("available");
  expect(unchanged[0].assigned_to).toBeNull();
  const noAudit = await client2`
    select count(*)::int as c from audit_logs
    where action = 'asset.assigned' and entity_id = ${assetId}`;
  expect(noAudit[0].c).toBe(0);
  await client2.end();
});

test("reviewer assigns an available asset — fully audited", async ({ page }) => {
  const client = sql();
  const target = await client`
    select id, serial_number from assets
    where status = 'available' order by created_at desc limit 1`;
  expect(target.length).toBe(1);
  const assetId = target[0].id as string;
  const serial = target[0].serial_number as string;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/assets");
  await page.getByPlaceholder(/search/i).fill(serial);

  const row = page.locator("tbody tr", { hasText: serial }).first();
  await row.getByPlaceholder(/assign to/i).fill("E2E Assignee");
  await row.getByRole("button", { name: /^assign$/i }).click();
  await expect(row.getByPlaceholder(/assign to/i)).toHaveCount(0);
  await expect(row).toContainText("E2E Assignee");
  await expect(row).toContainText("Assigned");

  const client2 = sql();
  const audit = await expectAuditRow(client2, "asset.assigned", assetId, USERS.reviewer.email);
  expect(audit.before.status).toBe("available");
  expect(audit.before.assignedTo).toBeNull();
  expect(audit.after.status).toBe("assigned");
  expect(audit.after.assignedTo).toBe("E2E Assignee");
  await client2.end();
});

test("admin retires an assigned asset — audit shows cleared assignee", async ({ page }) => {
  const client = sql();
  const target = await client`
    select id, serial_number, assigned_to from assets
    where status = 'assigned' order by created_at desc limit 1`;
  expect(target.length).toBe(1);
  const assetId = target[0].id as string;
  const serial = target[0].serial_number as string;
  const assignee = target[0].assigned_to as string;
  await client.end();

  await signIn(page, USERS.admin.email, USERS.admin.password);
  await page.goto("/assets");
  await page.getByPlaceholder(/search/i).fill(serial);

  const row = page.locator("tbody tr", { hasText: serial }).first();
  await row.getByRole("button", { name: /^retire$/i }).click();
  await expect(row).toContainText("Retired");
  await expect(row.getByRole("button", { name: /^retire$/i })).toHaveCount(0);

  const client2 = sql();
  const audit = await expectAuditRow(client2, "asset.retired", assetId, USERS.admin.email);
  expect(audit.before.status).toBe("assigned");
  expect(audit.before.assignedTo).toBe(assignee);
  expect(audit.after.status).toBe("retired");
  expect(audit.after.assignedTo).toBeNull();
  await client2.end();
});

test("viewer has no action controls on the inventory table", async ({ page }) => {
  // Unconditional: role gating must hold regardless of inventory contents.
  await signIn(page, USERS.viewer.email, USERS.viewer.password);
  await page.goto("/assets");
  await expect(page.getByRole("button", { name: /^assign$/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^retire$/i })).toHaveCount(0);
});

test("a crafted POST replaying a captured action is rejected server-side", async ({ page, browser }) => {
  const client = sql();
  // SSR HTML renders only the first table page (15 newest rows), so the
  // target must come from that window for its form to appear in the markup.
  // Any non-retired asset carries a Retire form.
  const target = await client`
    select id, serial_number, status from (
      select id, serial_number, status from assets order by created_at desc limit 15
    ) page1 where status <> 'retired' limit 1`;
  test.skip(target.length === 0, "no non-retired asset on the first table page");
  const assetId = target[0].id as string;
  const initialStatus = target[0].status as string;
  await client.end();

  // Admin renders the page; capture the exact hidden fields a no-JS browser
  // would submit for this asset's retire action. Parsed from the raw SSR
  // HTML: hydration strips these progressive-enhancement inputs from the
  // live DOM, so DOM extraction is unreliable.
  const adminCtx = await browser.newContext();
  const adminPage = await adminCtx.newPage();
  await signIn(adminPage, USERS.admin.email, USERS.admin.password);
  const html = await (await adminCtx.request.get("/assets")).text();
  const unescapeHtml = (s: string) =>
    s.replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  let fields: Record<string, string> | null = null;
  for (const form of html.match(/<form[\s\S]*?<\/form>/g) ?? []) {
    if (form.includes('name="assignedTo"') || !form.includes("Retire")) continue;
    const entries = [...form.matchAll(/<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?\s*\/?>/g)].map(
      (m) => [m[1], unescapeHtml(m[2] ?? "")] as [string, string],
    );
    // Bound-action encoding: $ACTION_<i>:1 holds the JSON array of bound args.
    const boundArgs = entries.find(([n]) => n.endsWith(":1"))?.[1] ?? "";
    if (boundArgs.includes(assetId)) {
      fields = Object.fromEntries(entries);
      break;
    }
  }
  if (!fields) throw new Error("Retire form for the target asset not found in SSR HTML");

  // Replaying the captured action as the viewer must fail server-side.
  await signIn(page, USERS.viewer.email, USERS.viewer.password);
  const rejected = await page.request.post("/assets", { multipart: fields });
  expect(rejected.status()).toBeGreaterThanOrEqual(400);
  const client2 = sql();
  const unchanged = await client2`select status from assets where id = ${assetId}`;
  expect(unchanged[0].status).toBe(initialStatus);
  const noAudit = await client2`
    select count(*)::int as c from audit_logs
    where action = 'asset.retired' and entity_id = ${assetId}`;
  expect(noAudit[0].c).toBe(0);

  // Positive control: the identical request as admin succeeds, proving the
  // rejection above is authorization, not broken transport.
  const allowed = await adminPage.request.post("/assets", { multipart: fields });
  expect(allowed.ok()).toBe(true);
  const retired = await client2`select status from assets where id = ${assetId}`;
  expect(retired[0].status).toBe("retired");
  await expectAuditRow(client2, "asset.retired", assetId, USERS.admin.email);
  await client2.end();
  await adminCtx.close();
});
