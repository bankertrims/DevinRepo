"use client";

import { DataTable, type ColumnDef } from "@/platform/data-table";
import { Badge } from "@/components/ui/badge";

type AuditRow = {
  id: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  createdAt: string;
};

function formatDateTime(iso: string) {
  return `${new Date(iso).toLocaleString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })} UTC`;
}

export function AuditTable({ rows }: { rows: AuditRow[] }) {
  const entities = Array.from(new Set(rows.map((r) => r.entity))).sort();

  const columns: ColumnDef<AuditRow>[] = [
    {
      key: "actor",
      header: "Actor",
      cell: (r) => r.actor,
      sortValue: (r) => r.actor,
    },
    {
      key: "action",
      header: "Action",
      cell: (r) => <span className="font-mono text-xs">{r.action}</span>,
      sortValue: (r) => r.action,
    },
    {
      key: "entity",
      header: "Entity",
      cell: (r) => <Badge variant="secondary">{r.entity}</Badge>,
      sortValue: (r) => r.entity,
      filterValue: (r) => r.entity,
      filterOptions: entities,
    },
    {
      key: "timestamp",
      header: "Timestamp",
      cell: (r) => (
        <span className="text-muted-foreground">
          {formatDateTime(r.createdAt)}
        </span>
      ),
      sortValue: (r) => r.createdAt,
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      searchText={(r) => `${r.actor} ${r.action} ${r.entity} ${r.entityId}`}
      pageSize={25}
    />
  );
}
