"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, featureFlags } from "@repo/db";
import { requireRole } from "@/lib/auth";
import { auditedMutation } from "@/platform/audit";

async function loadFlag(id: string) {
  const flag = await db.query.featureFlags.findFirst({
    where: eq(featureFlags.id, id),
  });
  if (!flag) throw new Error("Feature flag not found");
  return flag;
}

export async function toggleFlag(formData: FormData) {
  await requireRole("admin");
  const desired = String(formData.get("enabled")) === "true";
  const flag = await loadFlag(String(formData.get("id") ?? ""));
  if (flag.enabled === desired) return;

  await auditedMutation({
    action: "feature_flag.toggled",
    entity: "feature_flag",
    entityId: flag.id,
    readBefore: async (tx) => {
      const [row] = await tx
        .select({ enabled: featureFlags.enabled })
        .from(featureFlags)
        .where(eq(featureFlags.id, flag.id));
      return { enabled: row?.enabled };
    },
    mutate: async (tx) => {
      await tx
        .update(featureFlags)
        .set({ enabled: desired, updatedAt: new Date() })
        .where(eq(featureFlags.id, flag.id));
      return desired;
    },
    describeAfter: (enabled) => ({ enabled }),
  });

  revalidatePath("/flags");
  revalidatePath(`/flags/${flag.key}`);
}

export async function updateRollout(formData: FormData) {
  await requireRole("admin");
  // Browser validation (required/min/max/step) guards real input; anything
  // malformed that slips past is dropped rather than saved or erroring out.
  // Numeric forms the browser accepts (e.g. "20.0", "1e2") save as their
  // integer value so client and server never disagree.
  const raw = formData.get("rolloutPct");
  const str = typeof raw === "string" ? raw.trim() : "";
  const pct = Number(str);
  if (str === "" || !Number.isInteger(pct) || pct < 0 || pct > 100) return;
  const flag = await loadFlag(String(formData.get("id") ?? ""));
  if (pct === flag.rolloutPct) return;

  await auditedMutation({
    action: "feature_flag.rollout_updated",
    entity: "feature_flag",
    entityId: flag.id,
    readBefore: async (tx) => {
      const [row] = await tx
        .select({ rolloutPct: featureFlags.rolloutPct })
        .from(featureFlags)
        .where(eq(featureFlags.id, flag.id));
      return { rolloutPct: row?.rolloutPct };
    },
    mutate: async (tx) => {
      await tx
        .update(featureFlags)
        .set({ rolloutPct: pct, updatedAt: new Date() })
        .where(eq(featureFlags.id, flag.id));
      return pct;
    },
    describeAfter: (rolloutPct) => ({ rolloutPct }),
  });

  revalidatePath("/flags");
  revalidatePath(`/flags/${flag.key}`);
}
