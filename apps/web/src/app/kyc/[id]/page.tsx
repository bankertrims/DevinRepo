import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db, auditLogs, kycCases, users } from "@repo/db";
import { getSession } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CaseActions, NoteForm } from "./case-actions";

export const dynamic = "force-dynamic";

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

const ACTION_LABELS: Record<string, string> = {
  "kyc.case.created": "Case created",
  "kyc.case.approved": "Case approved",
  "kyc.case.rejected": "Case rejected",
  "kyc.case.escalated": "Case escalated",
  "kyc.case.note_added": "Note added",
  "kyc.case.assigned": "Reviewer assigned",
};

const fmtDateTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

type NoteEntry = { when: Date | null; author: string | null; text: string };

function parseNotes(notes: string | null): NoteEntry[] {
  if (!notes) return [];
  return notes.split("\n").filter(Boolean).map((line) => {
    const m = line.match(/^\[(.+?)\] ([^:]+): (.*)$/);
    if (m) {
      const when = new Date(m[1]);
      return {
        when: isNaN(when.getTime()) ? null : when,
        author: m[2],
        text: m[3],
      };
    }
    return { when: null, author: null, text: line };
  });
}

function auditDetail(
  entry: { action: string; before: unknown; after: unknown },
  userNames: Map<string, string>,
): string | null {
  const before = (entry.before ?? null) as Record<string, unknown> | null;
  const after = (entry.after ?? null) as Record<string, unknown> | null;
  if (before?.status && after?.status) {
    return `Status: ${before.status} → ${after.status}`;
  }
  if (entry.action === "kyc.case.note_added" && typeof after?.note === "string") {
    return after.note.length > 120 ? `${after.note.slice(0, 120)}…` : after.note;
  }
  if (entry.action === "kyc.case.assigned") {
    const name = (id: unknown) =>
      typeof id === "string" ? userNames.get(id) ?? "Unknown user" : "Unassigned";
    return `${name(before?.assignedReviewerId)} → ${name(after?.assignedReviewerId)}`;
  }
  return null;
}

export default async function KycCaseDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getSession();
  if (!session?.user) redirect("/signin");

  const kase = await db.query.kycCases.findFirst({
    where: eq(kycCases.id, params.id),
  });
  if (!kase) notFound();

  const [allUsers, timeline] = await Promise.all([
    db.select().from(users),
    db
      .select()
      .from(auditLogs)
      .where(and(eq(auditLogs.entity, "kyc_case"), eq(auditLogs.entityId, kase.id)))
      .orderBy(desc(auditLogs.createdAt)),
  ]);
  const userNames = new Map(allUsers.map((u) => [u.id, u.name]));
  const reviewers = allUsers
    .filter((u) => u.role === "reviewer")
    .map((u) => ({ id: u.id, name: u.name }));

  const docs = Array.isArray(kase.submittedDocs)
    ? (kase.submittedDocs as string[])
    : [];
  const notes = parseNotes(kase.notes);
  const canAct = session.user.role === "admin" || session.user.role === "reviewer";

  return (
    <div className="space-y-6">
      <Link
        href="/kyc"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Back to queue
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{kase.customerName}</h1>
        <Badge variant={STATUS_VARIANTS[kase.status]} className="capitalize">
          {kase.status}
        </Badge>
        <Badge variant={RISK_VARIANTS[kase.riskTier]} className="capitalize">
          {kase.riskTier} risk
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Case details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Customer</dt>
                  <dd className="text-right">{kase.customerName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="text-right">{kase.customerEmail}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="capitalize">{kase.status}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Risk tier</dt>
                  <dd className="capitalize">{kase.riskTier}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Assigned reviewer</dt>
                  <dd>
                    {kase.assignedReviewerId
                      ? userNames.get(kase.assignedReviewerId) ?? "Unknown"
                      : "Unassigned"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Created</dt>
                  <dd>{fmtDateTime.format(kase.createdAt)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Last updated</dt>
                  <dd>{fmtDateTime.format(kase.updatedAt)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Submitted documents ({docs.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {docs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No documents submitted.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {docs.map((doc) => (
                    <Badge
                      key={doc}
                      variant="outline"
                      className="font-normal normal-case"
                    >
                      {doc.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {canAct && (
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <CaseActions
                  caseId={kase.id}
                  status={kase.status}
                  reviewers={reviewers}
                  assignedReviewerId={kase.assignedReviewerId}
                />
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {notes.length === 0 ? (
                <p className="text-sm text-muted-foreground">No notes yet.</p>
              ) : (
                <ul className="space-y-3">
                  {notes.map((n, i) => (
                    <li key={i} className="rounded-md bg-muted/50 px-3 py-2 text-sm">
                      <p className="whitespace-pre-wrap">{n.text}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {n.author ?? "System"}
                        {n.when && ` · ${fmtDateTime.format(n.when)}`}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {canAct && <NoteForm caseId={kase.id} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Audit timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {timeline.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No audit entries for this case yet.
                </p>
              ) : (
                <ol className="relative ml-1.5 space-y-4 border-l pl-4">
                  {timeline.map((entry) => {
                    const detail = auditDetail(entry, userNames);
                    return (
                      <li key={entry.id} className="relative text-sm">
                        <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border bg-background" />
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                          <span className="font-medium">
                            {ACTION_LABELS[entry.action] ?? entry.action}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {fmtDateTime.format(entry.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {entry.actorEmail ?? "system"}
                        </p>
                        {detail && (
                          <p className="mt-0.5 text-muted-foreground">{detail}</p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
