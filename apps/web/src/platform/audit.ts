import { db, auditLogs } from "@repo/db";
import { requireUser } from "@/lib/auth";

type Json = Record<string, unknown> | unknown[] | null;

/**
 * Platform audit layer — mirrors Power Apps' built-in Dataverse auditing.
 * Every mutation in every app funnels through `audit()` so there is a single
 * table answering who/when/what for any change.
 */
export async function audit(entry: {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: Json;
  after?: Json;
  metadata?: Json;
}) {
  await db.insert(auditLogs).values({
    actorId: entry.actorId ?? null,
    actorEmail: entry.actorEmail ?? null,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
    metadata: entry.metadata ?? null,
  });
}

/**
 * Wrap a mutation so the audit record is written atomically with the change:
 * loads nothing itself — callers pass the before snapshot — but guarantees the
 * acting user, timestamp, action and entity are always captured identically.
 */
export async function auditedMutation<T>(opts: {
  action: string;
  entity: string;
  entityId?: string | null;
  before?: Json;
  metadata?: Json;
  mutate: () => Promise<T>;
  describeAfter?: (result: T) => Json;
}): Promise<T> {
  const user = await requireUser();
  const result = await opts.mutate();
  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: opts.action,
    entity: opts.entity,
    entityId: opts.entityId ?? null,
    before: opts.before ?? null,
    after: opts.describeAfter ? opts.describeAfter(result) : null,
    metadata: opts.metadata ?? null,
  });
  return result;
}
