"use server";

import { and, eq } from "drizzle-orm";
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
    readBefore: async (tx) => {
      const [row] = await tx
        .select({ status: refunds.status })
        .from(refunds)
        .where(eq(refunds.id, id));
      return { status: row?.status };
    },
    mutate: async (tx) => {
      // Conditional update: only one concurrent decision can win the row;
      // the loser updates 0 rows and no audit entry is written for it.
      const updated = await tx
        .update(refunds)
        .set({ status, processedAt: now, updatedAt: now })
        .where(and(eq(refunds.id, id), eq(refunds.status, "pending")))
        .returning({ id: refunds.id });
      if (updated.length === 0) throw new Error("Refund already processed");
    },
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
