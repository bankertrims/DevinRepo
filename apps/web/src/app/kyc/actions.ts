"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { db, kycCases, users } from "@repo/db";
import { requireRole } from "@/lib/auth";
import { auditedMutation } from "@/platform/audit";
import type { FormState } from "@/platform/form";

const DECISIONS = ["approved", "rejected", "escalated"] as const;
export type Decision = (typeof DECISIONS)[number];
type CaseStatus = (typeof kycCases.status.enumValues)[number];
type Actor = Awaited<ReturnType<typeof requireRole>>;

/** Allowed status transitions; approved and rejected are final. */
const TRANSITIONS: Record<
  CaseStatus,
  Partial<Record<Decision, { adminOnly: boolean }>>
> = {
  pending: {
    approved: { adminOnly: false },
    rejected: { adminOnly: false },
    escalated: { adminOnly: false },
  },
  escalated: {
    approved: { adminOnly: true },
    rejected: { adminOnly: true },
  },
  approved: {},
  rejected: {},
};

function allowedFromStatuses(decision: Decision, actor: Actor): CaseStatus[] {
  return (Object.keys(TRANSITIONS) as CaseStatus[]).filter((from) => {
    const rule = TRANSITIONS[from][decision];
    return rule !== undefined && (!rule.adminOnly || actor.role === "admin");
  });
}

/** Reviewers may only act on cases assigned to them; admins on any case. */
function assigneeGuard(actor: Actor): SQL | undefined {
  return actor.role === "admin"
    ? undefined
    : eq(kycCases.assignedReviewerId, actor.id);
}

function ensureAssigneeOrAdmin(
  kase: { assignedReviewerId: string | null },
  actor: Actor,
) {
  if (actor.role !== "admin" && kase.assignedReviewerId !== actor.id) {
    throw new Error("Only the assigned reviewer or an admin can act on this case.");
  }
}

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
    const user = await requireRole("admin", "reviewer");
    if (!DECISIONS.includes(decision)) return { ok: false, error: "Invalid decision" };
    const kase = await loadCase(caseId);
    ensureAssigneeOrAdmin(kase, user);
    const fromStatuses = allowedFromStatuses(decision, user);
    if (!fromStatuses.includes(kase.status)) {
      return { ok: false, error: `Cannot move a case from ${kase.status} to ${decision}.` };
    }
    await auditedMutation({
      action: `kyc.case.${decision}`,
      entity: "kyc_case",
      entityId: caseId,
      readBefore: async (tx) => {
        const [row] = await tx
          .select({ status: kycCases.status })
          .from(kycCases)
          .where(eq(kycCases.id, caseId))
          .for("update");
        return { status: row?.status };
      },
      mutate: async (tx) => {
        // The WHERE clause is the authoritative check: transition and
        // assignee are re-validated against the locked row.
        const updated = await tx
          .update(kycCases)
          .set({ status: decision, updatedAt: new Date() })
          .where(
            and(
              eq(kycCases.id, caseId),
              inArray(kycCases.status, fromStatuses),
              assigneeGuard(user),
            ),
          )
          .returning({ id: kycCases.id });
        if (updated.length === 0) {
          throw new Error("Case changed or is not assigned to you; reload and try again.");
        }
      },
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
    ensureAssigneeOrAdmin(await loadCase(caseId), user);
    const line = `[${new Date().toISOString()}] ${user.email}: ${note.replace(/\s+/g, " ")}`;
    await auditedMutation({
      action: "kyc.case.note_added",
      entity: "kyc_case",
      entityId: caseId,
      // append in SQL so concurrent notes never overwrite each other
      mutate: async (tx) => {
        const updated = await tx
          .update(kycCases)
          .set({
            notes: sql`case when ${kycCases.notes} is null then ${line} else ${kycCases.notes} || chr(10) || ${line} end`,
            updatedAt: new Date(),
          })
          .where(and(eq(kycCases.id, caseId), assigneeGuard(user)))
          .returning({ id: kycCases.id });
        if (updated.length === 0) {
          throw new Error("Only the assigned reviewer or an admin can act on this case.");
        }
      },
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
    const user = await requireRole("admin", "reviewer");
    const isAdmin = user.role === "admin";
    if (!isAdmin && reviewerId !== user.id) {
      return { ok: false, error: "Reviewers can only assign unassigned cases to themselves." };
    }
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
    if (!isAdmin && kase.assignedReviewerId !== null) {
      return { ok: false, error: "Reviewers can only assign unassigned cases to themselves." };
    }
    await auditedMutation({
      action: "kyc.case.assigned",
      entity: "kyc_case",
      entityId: caseId,
      readBefore: async (tx) => {
        const [row] = await tx
          .select({ assignedReviewerId: kycCases.assignedReviewerId })
          .from(kycCases)
          .where(eq(kycCases.id, caseId))
          .for("update");
        return { assignedReviewerId: row?.assignedReviewerId };
      },
      mutate: async (tx) => {
        const updated = await tx
          .update(kycCases)
          .set({ assignedReviewerId: reviewerId, updatedAt: new Date() })
          .where(
            and(
              eq(kycCases.id, caseId),
              isAdmin ? undefined : isNull(kycCases.assignedReviewerId),
            ),
          )
          .returning({ id: kycCases.id });
        if (updated.length === 0) {
          throw new Error("Case was already claimed; reload and try again.");
        }
      },
      describeAfter: () => ({ assignedReviewerId: reviewerId }),
    });
    refresh(caseId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: toMessage(e) };
  }
}
