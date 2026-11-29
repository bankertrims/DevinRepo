import { desc } from "drizzle-orm";
import { db, refunds } from "@repo/db";
import { Inbox } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RefundsTable, type RefundRow } from "./refunds-table";

export const dynamic = "force-dynamic";

function fmtCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    amount,
  );
}

export default async function RefundsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/signin");
  const canAct =
    session?.user.role === "admin" || session?.user.role === "reviewer";

  // Tiebreaker on id: seed data ties on createdAt (day granularity), and an
  // updated row physically moves in the heap — without a stable secondary key
  // Postgres reorders tied rows after every approve/deny.
  const all = await db
    .select()
    .from(refunds)
    .orderBy(desc(refunds.createdAt), desc(refunds.id));

  const approved = all.filter((r) => r.status === "approved");
  const volumeByCurrency = new Map<string, number>();
  for (const r of approved) {
    volumeByCurrency.set(
      r.currency,
      (volumeByCurrency.get(r.currency) ?? 0) + Number(r.amount),
    );
  }
  const volumeLines = Array.from(volumeByCurrency.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, total]) => ({ currency, formatted: fmtCurrency(total, currency) }));

  const pendingCount = all.filter((r) => r.status === "pending").length;

  const processed = all.filter((r) => r.processedAt !== null);
  let avgProcessing = "—";
  if (processed.length > 0) {
    const avgMs =
      processed.reduce(
        (sum, r) => sum + (r.processedAt!.getTime() - r.createdAt.getTime()),
        0,
      ) / processed.length;
    const avgHours = avgMs / 3_600_000;
    avgProcessing =
      avgHours >= 48
        ? `${(avgHours / 24).toFixed(1)} days`
        : `${avgHours.toFixed(1)} hours`;
  }

  const rows: RefundRow[] = all.map((r) => ({
    id: r.id,
    customerName: r.customerName,
    amount: r.amount,
    currency: r.currency,
    reason: r.reason,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    createdLabel: r.createdAt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }),
  }));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Refund operations</h1>
          <p className="mt-2 text-sm text-muted-foreground">Review requests and record decisions in the ledger.</p>
        </div>
        <dl className="refund-stats">
          <div><dt>Pending review</dt><dd>{pendingCount}</dd></div>
          <div><dt>Avg processing time</dt><dd>{avgProcessing}</dd></div>
          <div><dt>Approved volume</dt><dd>{volumeLines.length ? volumeLines.map(v => <div key={v.currency}>{v.formatted} <small className="text-xs text-muted-foreground">{v.currency}</small></div>) : "—"}</dd></div>
        </dl>
      </header>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <div className="rounded-full bg-muted p-3">
              <Inbox className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">No refunds yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              When a customer refund request is created it will show up here for
              review.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">All refunds</CardTitle>
            <CardDescription>
              {canAct ? "Select a request to review it in the decision bar." : "Read-only ledger of requests and decisions."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RefundsTable rows={rows} canAct={canAct} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
