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

test("approving a refund keeps neighbor order and row positions stable", async ({
  page,
}) => {
  const client = sql();
  const target = await client`
    select id, customer_name, amount, currency from refunds
    where status = 'pending' order by created_at desc, id desc limit 1`;
  expect(target.length).toBe(1);
  const customerName = target[0].customer_name as string;
  const amountText = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: target[0].currency as string,
  }).format(Number(target[0].amount));
  await client.end();

  await signIn(page, USERS.admin.email, USERS.admin.password);
  await page.goto("/refunds");

  // Default all-refunds view, page 1: capture order (stable cell text, no
  // status badge) and vertical position of every row.
  const rows = page.locator("tbody tr");
  // Positions are relative to the table so Playwright's scroll-into-view
  // before clicking doesn't count as movement.
  const captureRows = () =>
    rows.evaluateAll((trs) => {
      const tableTop = trs[0]?.closest("table")?.getBoundingClientRect().y ?? 0;
      return trs.map((tr) => {
        const tds = tr.querySelectorAll("td");
        return {
          key: [tds[0], tds[1], tds[2], tds[4]]
            .map((td) => td.textContent)
            .join("|"),
          y: tr.getBoundingClientRect().y - tableTop,
        };
      });
    });
  const before = await captureRows();

  const targetRow = rows
    .filter({ hasText: customerName })
    .filter({ hasText: amountText })
    .first();
  await targetRow.getByRole("button", { name: customerName, exact: true }).click();
  await page.getByRole("region", { name: "Refund decision" }).getByRole("button", { name: /^approve$/i }).click();
  await expect(
    targetRow.getByText("Approved", { exact: true }),
  ).toBeVisible();

  const after = await captureRows();
  expect(after.length).toBe(before.length);
  expect(after.map((r) => r.key)).toEqual(before.map((r) => r.key));
  for (let i = 0; i < before.length; i++) {
    expect(Math.abs(after[i].y - before[i].y)).toBeLessThanOrEqual(1);
  }
});

test("approve is audited and the double-approve guard holds", async ({ page }) => {
  const client = sql();
  const target = await client`
    select id, customer_name from refunds where status = 'pending' order by created_at desc, id desc limit 1`;
  expect(target.length).toBe(1);
  const refundId = target[0].id as string;
  const customerName = target[0].customer_name as string;
  await client.end();

  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/refunds");

  const row = page.locator("tbody tr", { hasText: customerName }).filter({hasText:"Pending"}).first();
  await row.getByRole("button").click();
  const decision = page.getByRole("region", { name: "Refund decision" });
  await expect(decision).toContainText(refundId.slice(0, 8));
  await decision.getByRole("button", { name: /^approve$/i }).click();
  await expect(decision.getByRole("button", { name: /^approve$/i })).toHaveCount(0);

  const client2 = sql();
  const audit = await expectAuditRow(client2, "refund.approved", refundId, USERS.reviewer.email);
  expect(audit.before.status).toBe("pending");
  expect(audit.after.status).toBe("approved");
  await client2.end();
});

test("the decision bar cannot act on a filtered-out request", async ({ page }) => {
  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/refunds");
  await page.getByLabel("Filter by Status").selectOption("pending");
  await page.locator("tbody tr").first().getByRole("button").click();
  const bar = page.getByRole("region", { name: "Refund decision" });
  await expect(bar.getByRole("button", { name: "Deny" })).toBeVisible();
  await page.getByLabel("Filter by Status").selectOption("approved");
  await expect(bar).toContainText("Select a refund");
  await expect(bar.getByRole("button")).toHaveCount(0);
});

test("denying a selected pending refund persists and audits the reviewer's decision", async ({ page }) => {
  const client = sql();
  try {
    const [target] = await client`
      select id, customer_name from refunds
      where status = 'pending' order by created_at desc, id desc limit 1`;
    expect(target).toBeDefined();

    await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
    await page.goto("/refunds");
    await page.getByLabel("Filter by Status").selectOption("pending");
    await page.locator("tbody tr").first().getByRole("button", { name: target.customer_name, exact: true }).click();
    const dock = page.getByRole("region", { name: "Refund decision" });
    await expect(dock).toContainText(`RF-${target.id.slice(0, 8)}`);
    await dock.getByRole("button", { name: "Deny", exact: true }).click();
    await expect(dock).toContainText("Select a refund");

    const [record] = await client`select status, processed_at from refunds where id = ${target.id}`;
    expect(record.status).toBe("denied");
    expect(record.processed_at).not.toBeNull();
    const audit = await expectAuditRow(client, "refund.denied", target.id, USERS.reviewer.email);
    expect(audit.before.status).toBe("pending");
    expect(audit.after.status).toBe("denied");
  } finally {
    await client.end();
  }
});

test("both refund decisions have a visible keyboard focus outline", async ({ page }) => {
  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/refunds");
  await page.getByLabel("Filter by Status").selectOption("pending");
  await page.locator("tbody tr").first().getByRole("button").click();

  const dock = page.getByRole("region", { name: "Refund decision" });
  // Back-tab from Deny to enter keyboard modality before checking both actions.
  await dock.getByRole("button", { name: "Deny" }).focus();
  await page.keyboard.press("Shift+Tab");
  for (const name of ["Approve", "Deny"]) {
    const button = dock.getByRole("button", { name });
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS("outline-style", "solid");
    await expect(button).toHaveCSS("outline-width", "2px");
    await expect(button).not.toHaveCSS("outline-color", "rgba(0, 0, 0, 0)");
    await page.keyboard.press("Tab");
  }
});

for (const width of [1280, 390]) {
  test(`tabbing through refund rows keeps focus above the decision bar at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
    await page.goto("/refunds");
    await page.getByLabel("Filter by Status").selectOption("pending");

    const customers = page.locator("tbody tr").getByRole("button");
    const dock = page.getByRole("region", { name: "Refund decision" });
    await customers.first().focus();
    await page.keyboard.press("Enter");
    await expect(dock.getByRole("button", { name: "Approve" })).toBeVisible();
    const count = await customers.count();
    expect(count).toBeGreaterThan(1);
    for (let i = 1; i < count; i++) {
      await page.keyboard.press("Tab");
      await expect(customers.nth(i)).toBeFocused();
      await expect.poll(() => dock.evaluate((bar) => {
        const focused = document.activeElement!.getBoundingClientRect();
        return focused.top >= 0 && focused.bottom + 4 <= Math.min(innerHeight, bar.getBoundingClientRect().top);
      })).toBe(true);
    }
  });
}

test("a growing decision bar keeps the selected refund visible without another Tab", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await signIn(page, USERS.reviewer.email, USERS.reviewer.password);
  await page.goto("/refunds");
  await page.getByLabel("Filter by Status").selectOption("pending");

  const customers = page.locator("tbody tr").getByRole("button");
  // A row below the first viewport can reach the dock by scrolling down from page top.
  const index = await customers.evaluateAll((buttons) =>
    buttons.findIndex((button) => button.getBoundingClientRect().bottom + scrollY >= innerHeight),
  );
  expect(index, "a pending refund below the first viewport").toBeGreaterThanOrEqual(0);
  const customer = customers.nth(index);
  const dock = page.getByRole("region", { name: "Refund decision" });
  await customer.focus();
  // Let scrolling triggered by the initial focus finish before testing resize alone.
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => done())));
  const measure = () => dock.evaluate((bar) => {
    const { top, height } = bar.getBoundingClientRect();
    return { height, gap: top - document.activeElement!.getBoundingClientRect().bottom };
  });
  const before = await measure();
  // Leave the focused row just clear of the collapsed bar, where wrapping would cover it.
  const initialGap = 8;
  await page.evaluate((dy) => window.scrollBy(0, dy), initialGap - before.gap);
  await expect.poll(async () => Math.abs((await measure()).gap - initialGap)).toBeLessThanOrEqual(1);

  await page.keyboard.press("Enter");
  await expect(customer).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await measure()).height).toBeGreaterThan(before.height + initialGap);
  await expect.poll(async () => (await measure()).gap).toBeGreaterThanOrEqual(4);
  await expect(customer).toBeFocused();
});
