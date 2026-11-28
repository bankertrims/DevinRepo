"use client";

import { DataTable, type ColumnDef } from "@/platform/data-table";
import { Pill, type Tone } from "@/components/pill";
import { Actor } from "@/components/actor";

type AuditRow = {
  id: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  createdAt: string;
};

const entityTones: Record<string, Tone> = {
  feature_flag: "violet",
  kyc_case: "blue",
  refund: "emerald",
};

function entityTone(entity: string): Tone {
  return entityTones[entity] ?? "zinc";
}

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
      cell: (r) => <Actor email={r.actor} />,
      sortValue: (r) => r.actor,
    },
    {
      key: "action",
      header: "Action",
      cell: (r) => (
        <span className="font-mono text-xs font-medium">{r.action}</span>
      ),
      sortValue: (r) => r.action,
    },
    {
      key: "entity",
      header: "Entity",
      cell: (r) => (
        <Pill tone={entityTone(r.entity)} className="font-mono">
          {r.entity}
        </Pill>
      ),
      sortValue: (r) => r.entity,
      filterValue: (r) => r.entity,
      filterOptions: entities,
    },
    {
      key: "timestamp",
      header: "Timestamp",
      cell: (r) => (
        <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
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
