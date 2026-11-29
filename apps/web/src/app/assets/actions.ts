"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, assets } from "@repo/db";
import { requireRole } from "@/lib/auth";
import { auditedMutation } from "@/platform/audit";

const idSchema = z.string().uuid();
const assignSchema = z.object({
  id: z.string().uuid(),
  assignedTo: z.string().trim().min(1).max(120),
});

async function loadAsset(id: string) {
  const asset = await db.query.assets.findFirst({
    where: eq(assets.id, id),
  });
  if (!asset) throw new Error("Asset not found");
  return asset;
}

export async function assignAsset(id: string, formData: FormData) {
  await requireRole("admin", "reviewer");
  const parsed = assignSchema.safeParse({
    id,
    assignedTo: formData.get("assignedTo"),
  });
  // Browser validation guards real input; anything malformed that slips past
  // (e.g. a whitespace-only assignee, which passes `required`) is dropped
  // rather than erroring out the page — same convention as /flags rollout.
  if (!parsed.success) return;
  const asset = await loadAsset(parsed.data.id);
  if (asset.status !== "available") {
    throw new Error("Only available assets can be assigned");
  }
  const assignee = parsed.data.assignedTo;

  await auditedMutation({
    action: "asset.assigned",
    entity: "asset",
    entityId: asset.id,
    readBefore: async (tx) => {
      const [row] = await tx
        .select({ status: assets.status, assignedTo: assets.assignedTo })
        .from(assets)
        .where(eq(assets.id, asset.id))
        .for("update");
      return { status: row?.status, assignedTo: row?.assignedTo ?? null };
    },
    mutate: async (tx) => {
      // Conditional update: a concurrent assign/retire updates 0 rows and
      // writes no audit entry.
      const updated = await tx
        .update(assets)
        .set({ status: "assigned", assignedTo: assignee, updatedAt: new Date() })
        .where(and(eq(assets.id, asset.id), eq(assets.status, "available")))
        .returning({ id: assets.id });
      if (updated.length === 0) throw new Error("Asset is no longer available");
    },
    describeAfter: () => ({ status: "assigned", assignedTo: assignee }),
  });

  revalidatePath("/assets");
}

export async function retireAsset(id: string) {
  await requireRole("admin", "reviewer");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return;
  const asset = await loadAsset(parsed.data);
  if (asset.status === "retired") return;

  await auditedMutation({
    action: "asset.retired",
    entity: "asset",
    entityId: asset.id,
    readBefore: async (tx) => {
      const [row] = await tx
        .select({ status: assets.status, assignedTo: assets.assignedTo })
        .from(assets)
        .where(eq(assets.id, asset.id))
        .for("update");
      return { status: row?.status, assignedTo: row?.assignedTo ?? null };
    },
    mutate: async (tx) => {
      const updated = await tx
        .update(assets)
        .set({ status: "retired", assignedTo: null, updatedAt: new Date() })
        .where(and(eq(assets.id, asset.id), ne(assets.status, "retired")))
        .returning({ id: assets.id });
      if (updated.length === 0) throw new Error("Asset already retired");
    },
    describeAfter: () => ({ status: "retired", assignedTo: null }),
  });

  revalidatePath("/assets");
}
