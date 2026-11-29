"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable, type ColumnDef } from "@/platform/data-table";
import { assignAsset, retireAsset } from "./actions";

export type AssetRow = {
  id: string;
  name: string;
  type: "laptop" | "monitor" | "peripheral" | "other";
  status: "available" | "assigned" | "retired";
  assignedTo: string | null;
  serialNumber: string;
  purchaseDate: string;
  purchaseLabel: string;
};

const statusVariant = {
  available: "success",
  assigned: "default",
  retired: "secondary",
} as const;

function capitalize(s: string) {
  return s[0].toUpperCase() + s.slice(1);
}

export function AssetsTable({
  rows,
  canAct,
}: {
  rows: AssetRow[];
  canAct: boolean;
}) {
  const columns: ColumnDef<AssetRow>[] = [
    {
      key: "name",
      header: "Asset",
      cell: (r) => <span className="font-medium">{r.name}</span>,
      sortValue: (r) => r.name,
    },
    {
      key: "type",
      header: "Type",
      cell: (r) => <Badge variant="secondary">{capitalize(r.type)}</Badge>,
      sortValue: (r) => r.type,
      filterValue: (r) => r.type,
      filterOptions: ["laptop", "monitor", "peripheral", "other"],
    },
    {
      key: "serial",
      header: "Serial number",
      cell: (r) => (
        <span className="font-mono text-xs text-muted-foreground">
          {r.serialNumber}
        </span>
      ),
      sortValue: (r) => r.serialNumber,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge variant={statusVariant[r.status]}>{capitalize(r.status)}</Badge>
      ),
      sortValue: (r) => r.status,
      filterValue: (r) => r.status,
      filterOptions: ["available", "assigned", "retired"],
    },
    {
      key: "assignedTo",
      header: "Assigned to",
      cell: (r) =>
        r.assignedTo ? (
          <span>{r.assignedTo}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
      sortValue: (r) => r.assignedTo ?? "",
    },
    {
      key: "purchased",
      header: "Purchased",
      cell: (r) => (
        <span className="text-muted-foreground tabular-nums">
          {r.purchaseLabel}
        </span>
      ),
      sortValue: (r) => r.purchaseDate,
    },
  ];

  if (canAct) {
    columns.push({
      key: "actions",
      header: "Actions",
      cell: (r) =>
        r.status === "retired" ? null : (
          <div className="flex items-center gap-1.5">
            {r.status === "available" && (
              <form
                action={assignAsset.bind(null, r.id)}
                className="flex items-center gap-1.5"
              >
                <Input
                  name="assignedTo"
                  placeholder="Assign to…"
                  required
                  maxLength={120}
                  className="h-8 w-32"
                  aria-label={`Assignee for ${r.name}`}
                />
                <Button type="submit" size="sm">
                  Assign
                </Button>
              </form>
            )}
            <form action={retireAsset.bind(null, r.id)}>
              <Button
                type="submit"
                size="sm"
                variant="outline"
                className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                Retire
              </Button>
            </form>
          </div>
        ),
    });
  }

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      searchText={(r) =>
        `${r.name} ${r.serialNumber} ${r.assignedTo ?? ""}`
      }
      pageSize={15}
      emptyMessage="No assets match the current filters."
    />
  );
}
