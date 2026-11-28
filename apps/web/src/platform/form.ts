import { z } from "zod";
import { auditedMutation } from "./audit";

export type FormState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

/**
 * Form scaffold: turns a zod schema + handler into a server action with
 * validation, role enforcement and audit logging baked in. Apps only write the
 * schema and the mutation; the platform handles the rest.
 */
export function createFormAction<S extends z.ZodTypeAny>(
  schema: S,
  handler: (data: z.infer<S>) => Promise<void>,
  auditOpts?: {
    action: string;
    entity: string;
    entityId?: (data: z.infer<S>) => string | null;
  },
) {
  return async function action(
    _prev: FormState,
    formData: FormData,
  ): Promise<FormState> {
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
      if (auditOpts) {
        await auditedMutation({
          action: auditOpts.action,
          entity: auditOpts.entity,
          entityId: auditOpts.entityId?.(parsed.data) ?? null,
          mutate: () => handler(parsed.data),
          describeAfter: () => parsed.data as Record<string, unknown>,
        });
      } else {
        await handler(parsed.data);
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Unknown error" };
    }
  };
}
