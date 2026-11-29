import { z } from "zod";
import { requireRole, type Role } from "@/lib/auth";
import { auditedMutation, type AuditTx, type Json } from "./audit";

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
 *
 * The audit row's `after` records only what the caller opts into: either
 * `auditFields` (an allowlist of parsed fields) or `describeAfter`. With
 * neither, `after` is null, so submitted values are never logged by default.
 */
export function createFormAction<S extends z.ZodTypeAny>(
  schema: S,
  handler: (data: z.infer<S>, tx: AuditTx) => Promise<void>,
  auditOpts: {
    roles: [Role, ...Role[]];
    action: string;
    entity: string;
    entityId?: (data: z.infer<S>) => string | null | Promise<string | null>;
  } & (
    | { auditFields?: readonly (keyof z.infer<S> & string)[]; describeAfter?: never }
    | { describeAfter: (data: z.infer<S>) => Json | Promise<Json>; auditFields?: never }
  ),
) {
  const describeAfter = async (data: z.infer<S>): Promise<Json> => {
    if (auditOpts.describeAfter) return auditOpts.describeAfter(data);
    if (!auditOpts.auditFields?.length) return null;
    const record = data as Record<string, unknown>;
    return Object.fromEntries(
      auditOpts.auditFields.filter((k) => k in record).map((k) => [k, record[k]]),
    );
  };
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
      // Awaited: callbacks declared in a "use server" module are compiled into
      // async server references, so they return promises at runtime.
      const entityId = (await auditOpts.entityId?.(parsed.data)) ?? null;
      const after = await describeAfter(parsed.data);
      await auditedMutation({
        action: auditOpts.action,
        entity: auditOpts.entity,
        entityId,
        mutate: (tx) => handler(parsed.data, tx),
        describeAfter: () => after,
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: toFormError(e) };
    }
  };
}
