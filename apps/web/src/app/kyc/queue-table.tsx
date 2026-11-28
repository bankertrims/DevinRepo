"use client";

import { useRouter } from "next/navigation";
import { DataTable, type ColumnDef } from "@/platform/data-table";
import { Badge } from "@/components/ui/badge";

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

const STATUS_VARIANTS = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
  escalated: "default",
} as const;

const RISK_VARIANTS = {
  low: "secondary",
  medium: "warning",
  high: "destructive",
} as const;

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
        <div className="font-medium">{row.customerName}</div>
        <div className="text-xs text-muted-foreground">{row.customerEmail}</div>
      </div>
    ),
    sortValue: (row) => row.customerName.toLowerCase(),
  },
  {
    key: "status",
    header: "Status",
    cell: (row) => (
      <Badge variant={STATUS_VARIANTS[row.status]} className="capitalize">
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
      <Badge variant={RISK_VARIANTS[row.riskTier]} className="capitalize">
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
    cell: (row) => row.docsCount,
    sortValue: (row) => row.docsCount,
  },
  {
    key: "created",
    header: "Created",
    cell: (row) => fmtDate.format(new Date(row.createdAt)),
    sortValue: (row) => new Date(row.createdAt).getTime(),
  },
];

export function QueueTable({ rows }: { rows: KycQueueRow[] }) {
  const router = useRouter();
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      searchText={(r) => `${r.customerName} ${r.customerEmail}`}
      pageSize={15}
      onRowClick={(r) => router.push(`/kyc/${r.id}`)}
      emptyMessage="No KYC cases match the current filters."
    />
  );
}
