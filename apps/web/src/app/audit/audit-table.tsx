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
  before: string;
  after: string;
  createdAt: string;
};

function parseObj(json: string): Record<string, unknown> {
  try {
    return json ? (JSON.parse(json) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function fmtVal(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function ChangeDiff({ before, after }: { before: string; after: string }) {
  const b = parseObj(before);
  const a = parseObj(after);
  const keys = Array.from(new Set([...Object.keys(b), ...Object.keys(a)])).slice(0, 4);
  if (keys.length === 0) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex max-w-md flex-wrap gap-x-3 gap-y-1">
      {keys.map((k) => (
        <span key={k} className="whitespace-nowrap font-mono text-xs">
          <span className="text-muted-foreground">{k}:</span>{" "}
          {k in b && (
            <span className={k in a ? "text-red-600 line-through" : ""}>{fmtVal(b[k])}</span>
          )}
          {k in b && k in a && " → "}
          {k in a && (
            <span className={k in b ? "text-emerald-700" : ""}>{fmtVal(a[k])}</span>
          )}
        </span>
      ))}
    </div>
  );
}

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
        <span className="inline-flex items-center gap-1.5">
          <Pill tone={entityTone(r.entity)} className="font-mono">
            {r.entity}
          </Pill>
          {r.entityId && (
            <span className="font-mono text-xs text-muted-foreground">
              #{r.entityId.slice(0, 8)}
            </span>
          )}
        </span>
      ),
      sortValue: (r) => r.entity,
      filterValue: (r) => r.entity,
      filterOptions: entities,
    },
    {
      key: "change",
      header: "Change",
      cell: (r) => <ChangeDiff before={r.before} after={r.after} />,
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
