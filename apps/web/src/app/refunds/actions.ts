"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, refunds } from "@repo/db";
import { auditedMutation } from "@/platform/audit";
import { requireRole } from "@/lib/auth";

async function processRefund(id: string, status: "approved" | "denied") {
  await requireRole("admin", "reviewer");
  const existing = await db.query.refunds.findFirst({
    where: eq(refunds.id, id),
  });
  if (!existing) throw new Error("Refund not found");
  if (existing.status !== "pending") throw new Error("Refund already processed");

  const now = new Date();
  await auditedMutation({
    action: `refund.${status}`,
    entity: "refund",
    entityId: id,
    before: { status: existing.status },
    mutate: () =>
      db
        .update(refunds)
        .set({ status, processedAt: now, updatedAt: now })
        .where(eq(refunds.id, id)),
    describeAfter: () => ({ status, processedAt: now.toISOString() }),
  });
  revalidatePath("/refunds");
}

export async function approveRefund(id: string) {
  await processRefund(id, "approved");
}

export async function denyRefund(id: string) {
  await processRefund(id, "denied");
}
