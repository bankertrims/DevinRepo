"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, vendors } from "@repo/db";
import { requireRole } from "@/lib/auth";
import { auditedMutation } from "@/platform/audit";
import type { FormState } from "@/platform/form";

const decisionSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
});
type Decision = z.infer<typeof decisionSchema>["decision"];

const noteSchema = z.object({
  id: z.string().uuid(),
  note: z.string().transform((s) => s.replace(/\r\n?/g, "\n")).pipe(
    z.string().trim().min(1, "Required").max(1000, "1000 characters max"),
  ),
});

function toMessage(e: unknown): string {
  if (e instanceof Error) {
    if (e.message === "UNAUTHENTICATED") return "You must be signed in.";
    if (e.message === "FORBIDDEN") return "Your role cannot perform this action.";
    return e.message;
  }
  return "Unknown error";
}

function refresh(id: string) {
  revalidatePath(`/vendors/${id}`);
  revalidatePath("/vendors");
}

/** Core decision write: approved/rejected are final, so the conditional
    UPDATE's WHERE clause is the authoritative guard against double-decides. */
async function processVendor(id: string, decision: Decision) {
  await requireRole("admin", "reviewer");
  const existing = await db.query.vendors.findFirst({
    where: eq(vendors.id, id),
  });
  if (!existing) throw new Error("Vendor not found");
  if (existing.status !== "pending") throw new Error("Vendor already decided");

  const now = new Date();
  await auditedMutation({
    action: `vendor.${decision}`,
    entity: "vendor",
    entityId: id,
    readBefore: async (tx) => {
      const [row] = await tx
        .select({ status: vendors.status })
        .from(vendors)
        .where(eq(vendors.id, id))
        .for("update");
      return { status: row?.status };
    },
    mutate: async (tx) => {
      const updated = await tx
        .update(vendors)
        .set({ status: decision, updatedAt: now })
        .where(and(eq(vendors.id, id), eq(vendors.status, "pending")))
        .returning({ id: vendors.id });
      if (updated.length === 0) throw new Error("Vendor already decided");
    },
    describeAfter: () => ({ status: decision }),
  });
}

/** Detail-page decision action: returns a FormState so the client can show
    the failure reason instead of crashing the form. */
export async function decideVendor(
  id: string,
  decision: unknown,
): Promise<FormState> {
  try {
    await requireRole("admin", "reviewer");
    const parsed = decisionSchema.safeParse({ id, decision });
    if (!parsed.success) return { ok: false, error: "Invalid decision request." };
    await processVendor(parsed.data.id, parsed.data.decision);
    refresh(parsed.data.id);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

/** Table-row form actions (bound with the row id, invoked as form actions). */
export async function approveVendor(id: string) {
  const parsed = decisionSchema.safeParse({ id, decision: "approved" });
  if (!parsed.success) throw new Error("Invalid decision request.");
  await processVendor(parsed.data.id, "approved");
  revalidatePath("/vendors");
}

export async function rejectVendor(id: string) {
  const parsed = decisionSchema.safeParse({ id, decision: "rejected" });
  if (!parsed.success) throw new Error("Invalid decision request.");
  await processVendor(parsed.data.id, "rejected");
  revalidatePath("/vendors");
}

export async function addVendorNote(
  vendorId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const user = await requireRole("admin", "reviewer");
    const parsed = noteSchema.safeParse({ id: vendorId, note: formData.get("note") });
    if (!parsed.success) {
      const noteIssue = parsed.error.issues.find((i) => i.path[0] === "note");
      if (!noteIssue) return { ok: false, error: "Invalid request." };
      return {
        ok: false,
        error:
          noteIssue.code === "too_small" || noteIssue.code === "invalid_type"
            ? "Note cannot be empty."
            : "Note is too long (1000 characters max).",
        fieldErrors: { note: noteIssue.message },
      };
    }
    const { id, note } = parsed.data;
    const existing = await db.query.vendors.findFirst({
      where: eq(vendors.id, id),
    });
    if (!existing) throw new Error("Vendor not found");
    // Indent continuation lines so only the server can start a new note entry.
    const line = `[${new Date().toISOString()}] ${user.email}: ${note.replaceAll("\n", "\n\t")}`;
    await auditedMutation({
      action: "vendor.note_added",
      entity: "vendor",
      entityId: id,
      // row-locked read so the audit before-state stays correct when two
      // reviewers add notes concurrently (the lock serializes the appends)
      readBefore: async (tx) => {
        const [row] = await tx
          .select({ notes: vendors.notes })
          .from(vendors)
          .where(eq(vendors.id, id))
          .for("update");
        return { notes: row?.notes ?? null };
      },
      // append in SQL so concurrent notes never overwrite each other
      mutate: async (tx) => {
        const updated = await tx
          .update(vendors)
          .set({
            notes: sql`case when ${vendors.notes} is null then ${line} else ${vendors.notes} || chr(10) || ${line} end`,
            updatedAt: new Date(),
          })
          .where(eq(vendors.id, id))
          .returning({ id: vendors.id });
        if (updated.length === 0) throw new Error("Vendor not found");
      },
      describeAfter: () => ({ note }),
    });
    refresh(id);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
