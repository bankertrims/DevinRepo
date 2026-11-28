import { desc } from "drizzle-orm";
import { db, auditLogs } from "@repo/db";
import { AuditTable } from "./audit-table";

export default async function AuditPage() {
  const entries = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(50);

  const rows = entries.map((e) => ({
    id: e.id,
    actor: e.actorEmail ?? "system",
    action: e.action,
    entity: e.entity,
    entityId: e.entityId ?? "",
    createdAt: e.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Audit Log</h1>
        <p className="text-sm text-muted-foreground">
          Last 50 changes across all entities, newest first. Filter by entity
          or search.
        </p>
      </div>
      <AuditTable rows={rows} />
    </div>
  );
}
