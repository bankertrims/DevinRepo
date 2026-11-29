"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type ColumnDef } from "@/platform/data-table";
import { approveRefund, denyRefund } from "./actions";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowUpRight, Check } from "lucide-react";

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

function DecisionButton({ deny = false }: { deny?: boolean }) {
  const { pending } = useFormStatus();
  return <Button type="submit" size="sm" variant={deny ? "outline" : "default"} disabled={pending}>
    {!deny && <Check size={14} aria-hidden="true"/>}{deny ? "Deny" : "Approve"}
  </Button>;
}

export function RefundsTable({
  rows,
  canAct,
}: {
  rows: RefundRow[];
  canAct: boolean;
}) {
  const [selected, select] = useState<string | null>(null);
  const queueRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const queue = queueRef.current;
    const dock = dockRef.current;
    if (!queue || !dock) return;

    let frame = 0;
    const revealFocus = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const control = document.activeElement;
        if (!control?.matches(":focus-visible") || !queue.contains(control) || dock.contains(control)) return;
        const rect = control.getBoundingClientRect();
        const dockTop = dock.getBoundingClientRect().top;
        // Native tab scrolling knows the viewport, but not the sticky overlay.
        const overlap = rect.bottom + 6 - dockTop;
        if (overlap > 0 && rect.top < innerHeight && dockTop < innerHeight) {
          window.scrollBy(0, overlap);
        }
      });
    };
    const resize = new ResizeObserver(revealFocus);
    resize.observe(dock);
    queue.addEventListener("focusin", revealFocus);
    return () => {
      queue.removeEventListener("focusin", revealFocus);
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  const columns: ColumnDef<RefundRow>[] = [
    {
      key: "customer",
      header: "Customer",
      cell: (r) => <button type="button" aria-pressed={selected === r.id} className="inline-flex items-center gap-2 text-left font-semibold hover:text-primary" onClick={() => select(r.id)}>
        {r.customerName}<ArrowUpRight size={13} className="text-muted-foreground" aria-hidden="true"/>
      </button>,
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

  return <div ref={queueRef}>
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      selectedKey={selected}
      onRowClick={(r) => select(r.id)}
      pageFooter={(visible) => {
        const current = visible.find((r) => r.id === selected);
        return <section ref={dockRef} className="decision-dock" aria-label="Refund decision">
          <div aria-live="polite" className="min-w-0">
            <div className="instrument-label">{current ? `Selected · RF-${current.id.slice(0, 8)}` : "Decision bar"}</div>
            <div className="mt-1 font-semibold">{current ? current.customerName : "Select a refund"} <span className="text-sm font-normal text-muted-foreground">{current ? ` / ${current.reason}` : "to see the request and its status."}</span></div>
          </div>
          {current && <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono">{fmtAmount(current.amount, current.currency)} <small>{current.currency}</small></span>
            {canAct && current.status === "pending" ? <>
              <form action={approveRefund.bind(null, current.id)}><DecisionButton/></form>
              <form action={denyRefund.bind(null, current.id)}><DecisionButton deny/></form>
            </> : <Badge className="capitalize" variant={statusVariant[current.status]}>{current.status}</Badge>}
          </div>}
        </section>;
      }}
      searchText={(r) => r.customerName}
      pageSize={15}
      emptyMessage="No refunds match the current filters."
    />
  </div>;
}
