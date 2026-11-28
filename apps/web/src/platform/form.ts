import { z } from "zod";
import { requireRole, type Role } from "@/lib/auth";
import { auditedMutation } from "./audit";

export type FormState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

function toFormError(e: unknown): string {
  if (e instanceof Error) {
    if (e.message === "UNAUTHENTICATED") return "You must be signed in.";
    if (e.message === "FORBIDDEN") return "Your role cannot perform this action.";
    return e.message;
  }
  return "Unknown error";
}

/**
 * Form scaffold: turns a zod schema + handler into a server action with
 * validation, role enforcement and audit logging baked in. Apps only write the
 * schema and the mutation; the platform handles the rest.
 *
 * `auditOpts.roles` is required: the action calls `requireRole(...roles)`
 * before parsing input or writing anything, so callers that don't hold one of
 * the listed roles are rejected server-side.
 */
export function createFormAction<S extends z.ZodTypeAny>(
  schema: S,
  handler: (data: z.infer<S>, tx: import("./audit").AuditTx) => Promise<void>,
  auditOpts: {
    roles: [Role, ...Role[]];
    action: string;
    entity: string;
    entityId?: (data: z.infer<S>) => string | null;
  },
) {
  return async function action(
    _prev: FormState,
    formData: FormData,
  ): Promise<FormState> {
    try {
      await requireRole(...auditOpts.roles);
    } catch (e) {
      return { ok: false, error: toFormError(e) };
    }
    const raw = Object.fromEntries(formData.entries());
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[String(issue.path[0] ?? "_")] = issue.message;
      }
      return { ok: false, error: "Validation failed", fieldErrors };
    }
    try {
      await auditedMutation({
        action: auditOpts.action,
        entity: auditOpts.entity,
        entityId: auditOpts.entityId?.(parsed.data) ?? null,
        mutate: (tx) => handler(parsed.data, tx),
        describeAfter: () => parsed.data as Record<string, unknown>,
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: toFormError(e) };
    }
  };
}
