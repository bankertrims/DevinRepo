import { type Page, expect } from "@playwright/test";
import postgres from "postgres";

export const USERS = {
  admin: { email: "admin@demo.dev", password: "admin123" },
  reviewer: { email: "reviewer@demo.dev", password: "reviewer123" },
  reviewer2: { email: "reviewer2@demo.dev", password: "reviewer123" },
  viewer: { email: "viewer@demo.dev", password: "viewer123" },
} as const;

export function sql() {
  return postgres(
    process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/devinrepo",
  );
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/signin");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/signin"), { timeout: 15_000 });
}

export async function expectAuditRow(
  client: postgres.Sql,
  action: string,
  entityId: string,
  actorEmail: string,
) {
  const rows = await client`
    select actor_email, before, after from audit_logs
    where action = ${action} and entity_id = ${entityId}
    order by created_at desc limit 1`;
  expect(rows.length).toBe(1);
  expect(rows[0].actor_email).toBe(actorEmail);
  return rows[0];
}
