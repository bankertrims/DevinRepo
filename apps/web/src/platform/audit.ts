import { db, auditLogs } from "@repo/db";
import { requireUser } from "@/lib/auth";

export type Json = Record<string, unknown> | unknown[] | null;

export type AuditTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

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
 * both run in ONE Postgres transaction, so a mutation can never land without
 * its audit row (and vice versa). `mutate` receives the transaction handle —
 * all writes inside it must use `tx`, not the global `db`.
 */
export async function auditedMutation<T>(opts: {
  action: string;
  entity: string;
  entityId?: string | null;
  before?: Json;
  /** Prefer this over `before` for edits to existing rows: it reads the
      previous state inside the write transaction, so concurrent editors can
      never strand a stale `before` value in the audit trail. */
  readBefore?: (tx: AuditTx) => Promise<Json>;
  metadata?: Json;
  mutate: (tx: AuditTx) => Promise<T>;
  describeAfter?: (result: T) => Json;
}): Promise<T> {
  const user = await requireUser();
  return db.transaction(async (tx) => {
    const before = opts.readBefore ? await opts.readBefore(tx) : opts.before ?? null;
    const result = await opts.mutate(tx);
    await tx.insert(auditLogs).values({
      actorId: user.id,
      actorEmail: user.email,
      action: opts.action,
      entity: opts.entity,
      entityId: opts.entityId ?? null,
      before,
      after: opts.describeAfter ? opts.describeAfter(result) : null,
      metadata: opts.metadata ?? null,
    });
    return result;
  });
}
