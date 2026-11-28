"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, users } from "@repo/db";
import { requireUser } from "@/lib/auth";
import { auditedMutation } from "@/platform/audit";
import type { FormState } from "@/platform/form";

const MIN_PASSWORD_LENGTH = 12;

export async function changePassword(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const user = await requireUser();
    const current = String(formData.get("current") ?? "");
    const next = String(formData.get("next") ?? "");
    const confirm = String(formData.get("confirm") ?? "");

    if (next.length < MIN_PASSWORD_LENGTH) {
      return {
        ok: false,
        error: "Validation failed",
        fieldErrors: { next: `${MIN_PASSWORD_LENGTH} characters minimum` },
      };
    }
    if (next !== confirm) {
      return {
        ok: false,
        error: "Validation failed",
        fieldErrors: { confirm: "Passwords do not match" },
      };
    }
    if (next === current) {
      return {
        ok: false,
        error: "Validation failed",
        fieldErrors: { next: "Must differ from your current password" },
      };
    }

    const row = await db.query.users.findFirst({
      where: eq(users.id, user.id),
      columns: { passwordHash: true },
    });
    if (!row || !(await bcrypt.compare(current, row.passwordHash))) {
      return {
        ok: false,
        error: "Validation failed",
        fieldErrors: { current: "Current password is incorrect" },
      };
    }

    const passwordHash = bcrypt.hashSync(next, 10);
    await auditedMutation({
      action: "user.password_rotated",
      entity: "user",
      entityId: user.id,
      mutate: async (tx) => {
        await tx
          .update(users)
          .set({ passwordHash, mustRotatePassword: false })
          .where(eq(users.id, user.id));
      },
      describeAfter: () => ({ rotated: true }),
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}
