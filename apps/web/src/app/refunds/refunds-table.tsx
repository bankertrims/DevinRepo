"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type ColumnDef } from "@/platform/data-table";
import { approveRefund, denyRefund } from "./actions";

export type RefundRow = {
  id: string;
  customerName: string;
  amount: string;
  currency: string;
  reason: string;
  status: "pending" | "approved" | "denied";
  createdAt: string;
  createdLabel: string;
};

const statusVariant = {
  pending: "warning",
  approved: "success",
  denied: "destructive",
} as const;

function fmtAmount(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    Number(amount),
  );
}

export function RefundsTable({
  rows,
  canAct,
}: {
  rows: RefundRow[];
  canAct: boolean;
}) {
  const columns: ColumnDef<RefundRow>[] = [
    {
      key: "customer",
      header: "Customer",
      cell: (r) => <span className="font-medium">{r.customerName}</span>,
      sortValue: (r) => r.customerName,
    },
    {
      key: "amount",
      header: "Amount",
      cell: (r) => (
        <span className="tabular-nums">
          <span className="font-medium">{fmtAmount(r.amount, r.currency)}</span>{" "}
          <span className="text-muted-foreground">{r.currency}</span>
        </span>
      ),
      sortValue: (r) => Number(r.amount),
    },
    {
      key: "reason",
      header: "Reason",
      cell: (r) => <span className="text-muted-foreground">{r.reason}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge variant={statusVariant[r.status]}>
          {r.status[0].toUpperCase() + r.status.slice(1)}
        </Badge>
      ),
      sortValue: (r) => r.status,
      filterValue: (r) => r.status,
      filterOptions: ["pending", "approved", "denied"],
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
      // Fixed-size shell whether or not the row has buttons, so a row losing
      // its Approve/Deny controls can't shrink its height or reflow the
      // column width and shift neighboring rows.
      cell: (r) => (
        <div
          className="flex h-8 w-[8.5rem] items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {r.status === "pending" && (
            <>
              <form action={approveRefund.bind(null, r.id)}>
                <Button type="submit" size="sm">
                  Approve
                </Button>
              </form>
              <form action={denyRefund.bind(null, r.id)}>
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  Deny
                </Button>
              </form>
            </>
          )}
        </div>
      ),
    });
  }

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      searchText={(r) => r.customerName}
      pageSize={15}
      emptyMessage="No refunds match the current filters."
    />
  );
}
