"use server";

import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db, users } from "@repo/db";
import { requireUser } from "@/lib/auth";
import { beginLoginAttempt, clientIp, loginSucceeded } from "@/lib/login-throttle";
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
    // bcrypt silently truncates at 72 bytes; a suffix-only change beyond that
    // would be accepted here but still sign in with the old password.
    if (Buffer.byteLength(next, "utf8") > 72) {
      return {
        ok: false,
        error: "Validation failed",
        fieldErrors: { next: "72 bytes maximum (bcrypt limit)" },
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

    // Checking the current password is a password guess: share sign-in's
    // per-email/per-IP failure budget so a stolen session can't brute-force it.
    const email = user.email.toLowerCase().trim();
    const ip = clientIp(headers());
    if (!beginLoginAttempt(email, ip)) {
      return { ok: false, error: "Too many attempts. Try again later." };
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
    loginSucceeded(email, ip);

    const passwordHash = bcrypt.hashSync(next, 10);
    await auditedMutation({
      action: "user.password_rotated",
      entity: "user",
      entityId: user.id,
      mutate: async (tx) => {
        // Re-check the hash in the write itself: if a concurrent rotation
        // already consumed this password, zero rows match and the attempt
        // fails instead of overwriting the owner's new password.
        const updated = await tx
          .update(users)
          .set({ passwordHash, mustRotatePassword: false })
          .where(and(eq(users.id, user.id), eq(users.passwordHash, row.passwordHash)))
          .returning({ id: users.id });
        if (updated.length === 0) {
          throw new Error("Password was already changed; sign in with the new one.");
        }
      },
      describeAfter: () => ({ rotated: true }),
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Unknown error" };
  }
}
