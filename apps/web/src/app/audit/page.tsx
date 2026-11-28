import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { db, auditLogs } from "@repo/db";
import { getSession } from "@/lib/auth";
import { AuditTable } from "./audit-table";

export default async function AuditPage() {
  const session = await getSession();
  if (!session?.user) redirect("/signin");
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
    before: e.before ? JSON.stringify(e.before) : "",
    after: e.after ? JSON.stringify(e.after) : "",
    createdAt: e.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Audit Log</h1>
          <span className="text-xs tabular-nums text-muted-foreground">
            last {rows.length} entries
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Every mutation across all entities, newest first — filter by entity or
          search by actor, action, or entity id.
        </p>
      </div>
      <AuditTable rows={rows} />
    </div>
  );
}
