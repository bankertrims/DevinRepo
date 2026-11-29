import { desc } from "drizzle-orm";
import { db, assets } from "@repo/db";
import { Boxes, Inbox, PackageCheck, UserCheck } from "lucide-react";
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
import { AssetsTable, type AssetRow } from "./assets-table";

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
    <Card role="group" aria-label={label} className="transition-shadow hover:shadow-md">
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

export default async function AssetsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/signin");
  const canAct =
    session?.user.role === "admin" || session?.user.role === "reviewer";

  const all = await db.select().from(assets).orderBy(desc(assets.createdAt));

  const assignedCount = all.filter((a) => a.status === "assigned").length;
  const availableCount = all.filter((a) => a.status === "available").length;

  const rows: AssetRow[] = all.map((a) => ({
    id: a.id,
    name: a.name,
    type: a.type,
    status: a.status,
    assignedTo: a.assignedTo,
    serialNumber: a.serialNumber,
    purchaseDate: a.purchaseDate.toISOString(),
    purchaseLabel: a.purchaseDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }),
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Assets</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {canAct
            ? "Track hardware inventory — assign and retire assets, every change audited."
            : "Read-only view. Only admins and reviewers can assign or retire assets."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total assets"
          subtext="across all types and statuses"
          icon={<Boxes className="h-5 w-5" />}
          iconClassName="bg-sky-500/10 text-sky-600"
        >
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {all.length}
          </span>
        </StatCard>
        <StatCard
          label="Assigned"
          subtext="currently in use by an employee"
          icon={<UserCheck className="h-5 w-5" />}
          iconClassName="bg-violet-500/10 text-violet-600"
        >
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {assignedCount}
          </span>
        </StatCard>
        <StatCard
          label="Available"
          subtext="ready to assign"
          icon={<PackageCheck className="h-5 w-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-600"
        >
          <span className="text-3xl font-semibold tracking-tight tabular-nums">
            {availableCount}
          </span>
        </StatCard>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <div className="rounded-full bg-muted p-3">
              <Inbox className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">No assets yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              When hardware is added to the inventory it will show up here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Inventory</CardTitle>
            <CardDescription>
              Assign available assets to employees or retire end-of-life
              hardware; use the filters to narrow the list.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AssetsTable rows={rows} canAct={canAct} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
