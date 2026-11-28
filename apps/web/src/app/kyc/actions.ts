"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { db, kycCases, users } from "@repo/db";
import { requireRole } from "@/lib/auth";
import { auditedMutation } from "@/platform/audit";
import type { FormState } from "@/platform/form";

const DECISIONS = ["approved", "rejected", "escalated"] as const;
export type Decision = (typeof DECISIONS)[number];

async function loadCase(caseId: string) {
  const kase = await db.query.kycCases.findFirst({
    where: eq(kycCases.id, caseId),
  });
  if (!kase) throw new Error("Case not found");
  return kase;
}

function toMessage(e: unknown): string {
  if (e instanceof Error) {
    if (e.message === "UNAUTHENTICATED") return "You must be signed in.";
    if (e.message === "FORBIDDEN") return "Your role cannot perform this action.";
    return e.message;
  }
  return "Unknown error";
}

function refresh(caseId: string) {
  revalidatePath(`/kyc/${caseId}`);
  revalidatePath("/kyc");
}

export async function setCaseStatus(
  caseId: string,
  decision: Decision,
): Promise<FormState> {
  try {
    await requireRole("admin", "reviewer");
    if (!DECISIONS.includes(decision)) return { ok: false, error: "Invalid decision" };
    const kase = await loadCase(caseId);
    if (kase.status === decision) {
      return { ok: false, error: `Case is already ${decision}.` };
    }
    await auditedMutation({
      action: `kyc.case.${decision}`,
      entity: "kyc_case",
      entityId: caseId,
      readBefore: async (tx) => {
        const [row] = await tx
          .select({ status: kycCases.status })
          .from(kycCases)
          .where(eq(kycCases.id, caseId));
        return { status: row?.status };
      },
      mutate: (tx) =>
        tx
          .update(kycCases)
          .set({ status: decision, updatedAt: new Date() })
          .where(eq(kycCases.id, caseId)),
      describeAfter: () => ({ status: decision }),
    });
    refresh(caseId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function addCaseNote(
  caseId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const user = await requireRole("admin", "reviewer");
    const note = String(formData.get("note") ?? "").trim();
    if (!note) return { ok: false, error: "Note cannot be empty.", fieldErrors: { note: "Required" } };
    if (note.length > 1000) {
      return { ok: false, error: "Note is too long (1000 characters max).", fieldErrors: { note: "1000 characters max" } };
    }
    await loadCase(caseId);
    const line = `[${new Date().toISOString()}] ${user.email}: ${note.replace(/\s+/g, " ")}`;
    await auditedMutation({
      action: "kyc.case.note_added",
      entity: "kyc_case",
      entityId: caseId,
      // append in SQL so concurrent notes never overwrite each other
      mutate: (tx) =>
        tx
          .update(kycCases)
          .set({
            notes: sql`case when ${kycCases.notes} is null then ${line} else ${kycCases.notes} || chr(10) || ${line} end`,
            updatedAt: new Date(),
          })
          .where(eq(kycCases.id, caseId)),
      describeAfter: () => ({ note }),
    });
    refresh(caseId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}

export async function assignReviewer(
  caseId: string,
  reviewerId: string | null,
): Promise<FormState> {
  try {
    await requireRole("admin", "reviewer");
    if (reviewerId) {
      const reviewer = await db.query.users.findFirst({
        where: eq(users.id, reviewerId),
      });
      if (!reviewer || reviewer.role !== "reviewer") {
        return { ok: false, error: "Assignee must be a user with the reviewer role." };
      }
    }
    const kase = await loadCase(caseId);
    if (kase.assignedReviewerId === reviewerId) {
      return { ok: false, error: "Case is already assigned to that reviewer." };
    }
    await auditedMutation({
      action: "kyc.case.assigned",
      entity: "kyc_case",
      entityId: caseId,
      readBefore: async (tx) => {
        const [row] = await tx
          .select({ assignedReviewerId: kycCases.assignedReviewerId })
          .from(kycCases)
          .where(eq(kycCases.id, caseId));
        return { assignedReviewerId: row?.assignedReviewerId };
      },
      mutate: (tx) =>
        tx
          .update(kycCases)
          .set({ assignedReviewerId: reviewerId, updatedAt: new Date() })
          .where(eq(kycCases.id, caseId)),
      describeAfter: () => ({ assignedReviewerId: reviewerId }),
    });
    refresh(caseId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
