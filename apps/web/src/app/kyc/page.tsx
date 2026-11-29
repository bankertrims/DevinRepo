import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { db, kycCases, users } from "@repo/db";
import { getSession } from "@/lib/auth";
import { QueueTable, type KycQueueRow } from "./queue-table";

export const dynamic = "force-dynamic";

export default async function KycQueuePage() {
  const session = await getSession();
  if (!session?.user) redirect("/signin");

  const [cases, allUsers] = await Promise.all([
    db.select().from(kycCases).orderBy(desc(kycCases.createdAt)),
    db.select().from(users),
  ]);
  const reviewerNames = new Map(allUsers.map((u) => [u.id, u.name]));

  const rows: KycQueueRow[] = cases.map((c) => ({
    id: c.id,
    customerName: c.customerName,
    customerEmail: c.customerEmail,
    status: c.status,
    riskTier: c.riskTier,
    reviewerName: c.assignedReviewerId
      ? reviewerNames.get(c.assignedReviewerId) ?? "Unknown"
      : null,
    docsCount: Array.isArray(c.submittedDocs) ? c.submittedDocs.length : 0,
    createdAt: c.createdAt.toISOString(),
  }));

  const counts = { pending: 0, approved: 0, rejected: 0, escalated: 0 };
  for (const c of cases) counts[c.status] += 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            KYC Review Queue
          </h1>
          <p className="text-sm text-muted-foreground">
            Triage and disposition incoming identity-verification cases.
          </p>
        </div>
        <span className="rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm">
          {cases.length} total cases
        </span>
      </div>
      <QueueTable rows={rows} counts={counts} />
    </div>
  );
}
