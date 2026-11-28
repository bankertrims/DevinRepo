"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DataTable, type ColumnDef } from "@/platform/data-table";
import { approveVendor, rejectVendor } from "./actions";

export type VendorRow = {
  id: string;
  name: string;
  category: "software" | "services" | "hardware";
  status: "pending" | "approved" | "rejected";
  riskTier: "low" | "medium" | "high";
  contactEmail: string;
  createdAt: string;
  createdLabel: string;
};

const STATUS_BADGE: Record<VendorRow["status"], string> = {
  pending: "border-amber-500/30 bg-amber-500/15 text-amber-700",
  approved: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700",
  rejected: "border-red-500/30 bg-red-500/15 text-red-700",
};

const CATEGORY_BADGE: Record<VendorRow["category"], string> = {
  software: "border-indigo-500/30 bg-indigo-500/10 text-indigo-700",
  services: "border-sky-500/30 bg-sky-500/10 text-sky-700",
  hardware: "border-violet-500/30 bg-violet-500/10 text-violet-700",
};

const RISK_BADGE: Record<VendorRow["riskTier"], string> = {
  low: "border-slate-400/30 bg-slate-500/10 text-slate-600",
  medium: "border-amber-500/30 bg-amber-500/15 text-amber-700",
  high: "border-red-500/30 bg-red-500/15 text-red-700",
};

export function VendorsTable({
  rows,
  canAct,
}: {
  rows: VendorRow[];
  canAct: boolean;
}) {
  const router = useRouter();

  const columns: ColumnDef<VendorRow>[] = [
    {
      key: "vendor",
      header: "Vendor",
      cell: (r) => (
        <div>
          {/* real link so keyboard users can focus/open a vendor; row click still works */}
          <Link
            href={`/vendors/${r.id}`}
            className="font-medium transition-colors hover:text-primary hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {r.name}
          </Link>
          <div className="text-xs text-muted-foreground">{r.contactEmail}</div>
        </div>
      ),
      sortValue: (r) => r.name.toLowerCase(),
    },
    {
      key: "category",
      header: "Category",
      cell: (r) => (
        <Badge
          variant="outline"
          className={cn("capitalize", CATEGORY_BADGE[r.category])}
        >
          {r.category}
        </Badge>
      ),
      sortValue: (r) => r.category,
      filterValue: (r) => r.category,
      filterOptions: ["software", "services", "hardware"],
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge
          variant="outline"
          className={cn("capitalize", STATUS_BADGE[r.status])}
        >
          {r.status}
        </Badge>
      ),
      sortValue: (r) => r.status,
      filterValue: (r) => r.status,
      filterOptions: ["pending", "approved", "rejected"],
    },
    {
      key: "risk",
      header: "Risk tier",
      cell: (r) => (
        <Badge
          variant="outline"
          className={cn("capitalize", RISK_BADGE[r.riskTier])}
        >
          {r.riskTier}
        </Badge>
      ),
      filterValue: (r) => r.riskTier,
      filterOptions: ["low", "medium", "high"],
    },
    {
      key: "created",
      header: "Created",
      cell: (r) => (
        <span className="text-muted-foreground tabular-nums">
          {r.createdLabel}
        </span>
      ),
      sortValue: (r) => r.createdAt,
    },
  ];

  if (canAct) {
    columns.push({
      key: "actions",
      header: "Actions",
      cell: (r) =>
        r.status === "pending" ? (
          <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
            <form action={approveVendor.bind(null, r.id)}>
              <Button type="submit" size="sm">
                Approve
              </Button>
            </form>
            <form action={rejectVendor.bind(null, r.id)}>
              <Button
                type="submit"
                size="sm"
                variant="outline"
                className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                Reject
              </Button>
            </form>
          </div>
        ) : null,
    });
  }

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      searchText={(r) => `${r.name} ${r.contactEmail}`}
      pageSize={15}
      onRowClick={(r) => router.push(`/vendors/${r.id}`)}
      emptyMessage="No vendors match the current filters."
    />
  );
}
