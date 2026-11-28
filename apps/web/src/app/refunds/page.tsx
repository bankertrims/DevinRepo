import { desc } from "drizzle-orm";
import { db, refunds } from "@repo/db";
import { getSession } from "@/lib/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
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
  const canAct =
    session?.user.role === "admin" || session?.user.role === "reviewer";

  const all = await db.select().from(refunds).orderBy(desc(refunds.createdAt));

  const volumeByCurrency = new Map<string, number>();
  for (const r of all) {
    if (r.status !== "approved") continue;
    volumeByCurrency.set(
      r.currency,
      (volumeByCurrency.get(r.currency) ?? 0) + Number(r.amount),
    );
  }
  const volumeLines = Array.from(volumeByCurrency.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, total]) => `${fmtCurrency(total, currency)} ${currency}`);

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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Refunds</h1>
        <p className="text-sm text-muted-foreground">
          Review and process customer refund requests.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Approved volume (by currency)</CardDescription>
          </CardHeader>
          <CardContent>
            {volumeLines.length === 0 ? (
              <div className="text-2xl font-semibold">—</div>
            ) : (
              volumeLines.map((line) => (
                <div key={line} className="text-2xl font-semibold">
                  {line}
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending refunds</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{pendingCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Avg processing time (processed refunds)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{avgProcessing}</div>
          </CardContent>
        </Card>
      </div>

      <RefundsTable rows={rows} canAct={canAct} />
    </div>
  );
}
