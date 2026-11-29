"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DataTable, type ColumnDef } from "@/platform/data-table";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type KycQueueRow = {
  id: string;
  customerName: string;
  customerEmail: string;
  status: "pending" | "approved" | "rejected" | "escalated";
  riskTier: "low" | "medium" | "high";
  reviewerName: string | null;
  docsCount: number;
  createdAt: string;
};

type Status = KycQueueRow["status"];

const STATUS_BADGE: Record<Status, string> = {
  pending: "border-amber-500/30 bg-amber-500/15 text-amber-700",
  approved: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700",
  rejected: "border-red-500/30 bg-red-500/15 text-red-700",
  escalated: "border-orange-500/30 bg-orange-500/15 text-orange-700",
};

const STATUS_DOT: Record<Status, string> = {
  pending: "bg-amber-500",
  approved: "bg-emerald-500",
  rejected: "bg-red-500",
  escalated: "bg-orange-500",
};

const RISK_BADGE: Record<KycQueueRow["riskTier"], string> = {
  low: "border-slate-400/30 bg-slate-500/10 text-slate-600",
  medium: "border-amber-500/30 bg-amber-500/15 text-amber-700",
  high: "border-red-500/30 bg-red-500/15 text-red-700",
};

const fmtDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const columns: ColumnDef<KycQueueRow>[] = [
  {
    key: "customer",
    header: "Customer",
    cell: (row) => (
      <div>
        {/* real link so keyboard users can focus/open a case; row click still works */}
        <Link
          href={`/kyc/${row.id}`}
          className="font-medium transition-colors hover:text-primary hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {row.customerName}
        </Link>
        <div className="text-xs text-muted-foreground">{row.customerEmail}</div>
      </div>
    ),
    sortValue: (row) => row.customerName.toLowerCase(),
  },
  {
    key: "status",
    header: "Status",
    cell: (row) => (
      <Badge variant="outline" className={cn("capitalize", STATUS_BADGE[row.status])}>
        {row.status}
      </Badge>
    ),
    filterValue: (row) => row.status,
    filterOptions: ["pending", "approved", "rejected", "escalated"],
  },
  {
    key: "risk",
    header: "Risk tier",
    cell: (row) => (
      <Badge variant="outline" className={cn("capitalize", RISK_BADGE[row.riskTier])}>
        {row.riskTier}
      </Badge>
    ),
    filterValue: (row) => row.riskTier,
    filterOptions: ["low", "medium", "high"],
  },
  {
    key: "reviewer",
    header: "Assigned reviewer",
    cell: (row) =>
      row.reviewerName ?? <span className="text-muted-foreground">Unassigned</span>,
  },
  {
    key: "docs",
    header: "Docs",
    cell: (row) => (
      <span className="tabular-nums text-muted-foreground">{row.docsCount}</span>
    ),
    sortValue: (row) => row.docsCount,
  },
  {
    key: "created",
    header: "Created",
    cell: (row) => (
      <span className="text-muted-foreground">
        {fmtDate.format(new Date(row.createdAt))}
      </span>
    ),
    sortValue: (row) => new Date(row.createdAt).getTime(),
  },
];

export function QueueTable({
  rows,
  counts,
}: {
  rows: KycQueueRow[];
  counts: Record<Status, number>;
}) {
  const router = useRouter();
  const [chip, setChip] = React.useState<Status | null>(null);
  const visible = chip ? rows.filter((r) => r.status === chip) : rows;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["pending", "escalated", "approved", "rejected"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={chip === s}
            onClick={() => setChip(chip === s ? null : s)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-xs font-medium capitalize shadow-sm transition-all hover:-translate-y-px hover:shadow",
              chip === s
                ? "border-transparent bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className={cn("h-2 w-2 rounded-full", STATUS_DOT[s])} />
            {s}
            <span
              className={cn(
                "rounded-full px-1.5 tabular-nums",
                chip === s ? "bg-background/20" : "bg-muted text-foreground",
              )}
            >
              {counts[s]}
            </span>
          </button>
        ))}
        {chip && (
          <button
            type="button"
            onClick={() => setChip(null)}
            className="text-xs text-muted-foreground underline-offset-2 hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      <div className="rounded-xl border bg-card p-4 shadow-sm">
        {/* key remounts the table on chip change so page/filters/sort reset instead of clamping stale state */}
        <DataTable
          key={chip ?? "all"}
          columns={columns}
          rows={visible}
          rowKey={(r) => r.id}
          searchText={(r) => `${r.customerName} ${r.customerEmail}`}
          pageSize={15}
          onRowClick={(r) => router.push(`/kyc/${r.id}`)}
          emptyMessage="No KYC cases match the current filters."
        />
      </div>
    </div>
  );
}
