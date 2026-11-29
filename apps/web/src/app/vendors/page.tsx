import { and, desc, eq, gte } from "drizzle-orm";
import { db, auditLogs, vendors } from "@repo/db";
import { BadgeCheck, Building2, Hourglass, Inbox } from "lucide-react";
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
import { VendorsTable, type VendorRow } from "./vendors-table";

export const dynamic = "force-dynamic";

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

export default async function VendorsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/signin");
  const canAct =
    session?.user.role === "admin" || session?.user.role === "reviewer";

  const all = await db.select().from(vendors).orderBy(desc(vendors.createdAt));

  const pendingCount = all.filter((v) => v.status === "pending").length;

  // Approval dates come from the audit trail, not updatedAt: adding a note
  // bumps updatedAt too, which would recount an older approval this month.
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthApprovals = await db
    .select({ entityId: auditLogs.entityId })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.action, "vendor.approved"),
        gte(auditLogs.createdAt, monthStart),
      ),
    );
  const approvedThisMonth = new Set(monthApprovals.map((r) => r.entityId)).size;
  const approvedTotal = all.filter((v) => v.status === "approved").length;

  const categoryCounts = { software: 0, services: 0, hardware: 0 };
  for (const v of all) categoryCounts[v.category] += 1;
  const categoryLine = (
    ["software", "services", "hardware"] as const
  )
    .map((c) => `${categoryCounts[c]} ${c}`)
    .join(" · ");

  const rows: VendorRow[] = all.map((v) => ({
    id: v.id,
    name: v.name,
    category: v.category,
    status: v.status,
    riskTier: v.riskTier,
    contactEmail: v.contactEmail,
    createdAt: v.createdAt.toISOString(),
    createdLabel: v.createdAt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }),
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Vendor Onboarding
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Intake, diligence, and approval for new suppliers.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total vendors"
          subtext={categoryLine}
          icon={<Building2 className="h-5 w-5" />}
          iconClassName="bg-primary/10 text-primary"
        >
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {all.length}
          </span>
        </StatCard>
        <StatCard
          label="Pending review"
          subtext={`of ${all.length} total vendor${all.length === 1 ? "" : "s"} awaiting a decision`}
          icon={<Hourglass className="h-5 w-5" />}
          iconClassName="bg-amber-500/10 text-amber-600"
        >
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {pendingCount}
          </span>
        </StatCard>
        <StatCard
          label="Approved this month"
          subtext={`${approvedTotal} approved vendor${approvedTotal === 1 ? "" : "s"} overall`}
          icon={<BadgeCheck className="h-5 w-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-600"
        >
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {approvedThisMonth}
          </span>
        </StatCard>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <div className="rounded-full bg-muted p-3">
              <Inbox className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">No vendors yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              When a supplier starts onboarding it will show up here for
              diligence and review.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">All vendors</CardTitle>
            <CardDescription>
              Approve or reject vendors pending review; use the filters to
              narrow the list.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <VendorsTable rows={rows} canAct={canAct} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
