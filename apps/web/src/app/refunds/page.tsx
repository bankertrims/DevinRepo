import { desc } from "drizzle-orm";
import { db, refunds } from "@repo/db";
import { CircleDollarSign, Hourglass, Inbox, Timer } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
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

function StatCard({
  label,
  subtext,
  icon,
  iconClassName,
  children,
}: {
  label: string;
  subtext: string;
  icon: React.ReactNode;
  iconClassName: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <div className={cn("rounded-lg p-2", iconClassName)}>{icon}</div>
        </div>
        <div className="mt-2">{children}</div>
        <p className="mt-1.5 text-xs text-muted-foreground">{subtext}</p>
      </CardContent>
    </Card>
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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Refunds</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review and process customer refund requests.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Approved volume"
          subtext={`${approved.length} approved refund${approved.length === 1 ? "" : "s"}, grouped by currency`}
          icon={<CircleDollarSign className="h-5 w-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-600"
        >
          {volumeLines.length === 0 ? (
            <span className="text-3xl font-semibold tracking-tight">—</span>
          ) : (
            <div className="space-y-0.5">
              {volumeLines.map(({ currency, formatted }) => (
                <div key={currency} className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-semibold tracking-tight tabular-nums">
                    {formatted}
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">
                    {currency}
                  </span>
                </div>
              ))}
            </div>
          )}
        </StatCard>
        <StatCard
          label="Pending review"
          subtext={`of ${all.length} total refund${all.length === 1 ? "" : "s"}`}
          icon={<Hourglass className="h-5 w-5" />}
          iconClassName="bg-amber-500/10 text-amber-600"
        >
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {pendingCount}
          </span>
        </StatCard>
        <StatCard
          label="Avg processing time"
          subtext={`${processed.length} processed refund${processed.length === 1 ? "" : "s"}, created to decision`}
          icon={<Timer className="h-5 w-5" />}
          iconClassName="bg-sky-500/10 text-sky-600"
        >
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {avgProcessing}
          </span>
        </StatCard>
      </div>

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
              Approve or deny pending requests; use the filters to narrow the
              list.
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
