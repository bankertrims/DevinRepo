import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  FileText,
  History,
  ShieldCheck,
  StickyNote,
  User,
} from "lucide-react";
import { db, auditLogs, kycCases, users } from "@repo/db";
import { getSession } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { CaseActions, NoteForm } from "./case-actions";

export const dynamic = "force-dynamic";

const STATUS_BADGE = {
  pending: "border-amber-500/30 bg-amber-500/15 text-amber-700",
  approved: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700",
  rejected: "border-red-500/30 bg-red-500/15 text-red-700",
  escalated: "border-orange-500/30 bg-orange-500/15 text-orange-700",
} as const;

const RISK_BADGE = {
  low: "border-slate-400/30 bg-slate-500/10 text-slate-600",
  medium: "border-amber-500/30 bg-amber-500/15 text-amber-700",
  high: "border-red-500/30 bg-red-500/15 text-red-700",
} as const;

const ACTION_LABELS: Record<string, string> = {
  "kyc.case.created": "Case created",
  "kyc.case.approved": "Case approved",
  "kyc.case.rejected": "Case rejected",
  "kyc.case.escalated": "Case escalated",
  "kyc.case.note_added": "Note added",
  "kyc.case.assigned": "Reviewer assigned",
};

const ACTION_DOT: Record<string, string> = {
  "kyc.case.created": "bg-slate-400",
  "kyc.case.approved": "bg-emerald-500",
  "kyc.case.rejected": "bg-red-500",
  "kyc.case.escalated": "bg-orange-500",
  "kyc.case.note_added": "bg-blue-500",
  "kyc.case.assigned": "bg-violet-500",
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

function SectionTitle({
  icon: Icon,
  children,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <CardTitle className="flex items-center gap-2 text-base">
        <Icon className="h-4 w-4 text-muted-foreground" />
        {children}
      </CardTitle>
      {hint && (
        <span className="text-xs text-muted-foreground">{hint}</span>
      )}
    </div>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b py-2.5 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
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
  const isAdmin = session.user.role === "admin";
  const isAssignee = kase.assignedReviewerId === session.user.id;
  // Mirrors the server-side rules in ../actions.ts: decisions and notes are
  // limited to the assigned reviewer or an admin; reviewers can only claim
  // unassigned cases.
  const canActOnCase = isAdmin || isAssignee;
  const reviewerCanClaim =
    session.user.role === "reviewer" && kase.assignedReviewerId === null;
  const caseOpen = kase.status === "pending" || kase.status === "escalated";
  const showActions = isAdmin || reviewerCanClaim || (isAssignee && caseOpen);

  return (
    <div>
      {/* sticky case header */}
      <div className="sticky top-0 z-20 -mx-4 border-b bg-background/80 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/kyc"
              aria-label="Back to queue"
              className="rounded-full border bg-card p-1.5 shadow-sm transition-colors hover:bg-accent"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="truncate text-lg font-semibold tracking-tight">
                  {kase.customerName}
                </h1>
                <Badge
                  variant="outline"
                  className={cn("capitalize", STATUS_BADGE[kase.status])}
                >
                  {kase.status}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn("capitalize", RISK_BADGE[kase.riskTier])}
                >
                  {kase.riskTier} risk
                </Badge>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {kase.customerEmail} · case {kase.id.slice(0, 8)}
              </p>
            </div>
          </div>
          <div className="hidden text-right text-xs leading-5 text-muted-foreground sm:block">
            <div>Created {fmtDateTime.format(kase.createdAt)}</div>
            <div>Updated {fmtDateTime.format(kase.updatedAt)}</div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* left: case facts */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="shadow-sm transition-shadow hover:shadow">
            <CardHeader>
              <SectionTitle icon={User}>Case details</SectionTitle>
            </CardHeader>
            <CardContent>
              <dl>
                <Fact label="Customer">{kase.customerName}</Fact>
                <Fact label="Email">{kase.customerEmail}</Fact>
                <Fact label="Status">
                  <span className="capitalize">{kase.status}</span>
                </Fact>
                <Fact label="Risk tier">
                  <span className="capitalize">{kase.riskTier}</span>
                </Fact>
                <Fact label="Assigned reviewer">
                  {kase.assignedReviewerId
                    ? userNames.get(kase.assignedReviewerId) ?? "Unknown"
                    : "Unassigned"}
                </Fact>
                <Fact label="Created">{fmtDateTime.format(kase.createdAt)}</Fact>
                <Fact label="Last updated">
                  {fmtDateTime.format(kase.updatedAt)}
                </Fact>
              </dl>
            </CardContent>
          </Card>

          <Card className="shadow-sm transition-shadow hover:shadow">
            <CardHeader>
              <SectionTitle icon={FileText} hint={`${docs.length} submitted`}>
                Documents
              </SectionTitle>
            </CardHeader>
            <CardContent>
              {docs.length === 0 ? (
                <EmptyState>No documents submitted yet.</EmptyState>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {docs.map((doc) => (
                    <span
                      key={doc}
                      className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1 text-xs capitalize shadow-sm transition-shadow hover:shadow"
                    >
                      <FileText className="h-3 w-3 text-muted-foreground" />
                      {doc.replace(/_/g, " ")}
                    </span>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* right: actions, notes, audit trail */}
        <div className="space-y-6 lg:col-span-3">
          {showActions && (
            <Card className="shadow-sm">
              <CardHeader>
                <SectionTitle icon={ShieldCheck}>Review actions</SectionTitle>
              </CardHeader>
              <CardContent>
                <CaseActions
                  caseId={kase.id}
                  status={kase.status}
                  reviewers={reviewers}
                  assignedReviewerId={kase.assignedReviewerId}
                  role={session.user.role}
                  userId={session.user.id}
                />
              </CardContent>
            </Card>
          )}

          <Card className="shadow-sm transition-shadow hover:shadow">
            <CardHeader>
              <SectionTitle icon={StickyNote} hint={`${notes.length} note${notes.length === 1 ? "" : "s"}`}>
                Notes
              </SectionTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {notes.length === 0 ? (
                <EmptyState>
                  No notes yet{canActOnCase ? " — add the first one below." : "."}
                </EmptyState>
              ) : (
                <ul className="space-y-2.5">
                  {notes.map((n, i) => (
                    <li
                      key={i}
                      className="rounded-lg border bg-muted/30 px-3.5 py-2.5 text-sm shadow-sm"
                    >
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {n.text}
                      </p>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {n.author ?? "System"}
                        {n.when && ` · ${fmtDateTime.format(n.when)}`}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {canActOnCase && <NoteForm caseId={kase.id} />}
            </CardContent>
          </Card>

          <Card className="shadow-sm transition-shadow hover:shadow">
            <CardHeader>
              <SectionTitle
                icon={History}
                hint={`${timeline.length} entr${timeline.length === 1 ? "y" : "ies"}`}
              >
                Audit timeline
              </SectionTitle>
            </CardHeader>
            <CardContent>
              {timeline.length === 0 ? (
                <EmptyState>No audit entries for this case yet.</EmptyState>
              ) : (
                <ol className="relative ml-1.5 space-y-5 border-l pl-5">
                  {timeline.map((entry) => {
                    const detail = auditDetail(entry, userNames);
                    return (
                      <li key={entry.id} className="relative text-sm">
                        <span
                          className={cn(
                            "absolute -left-[26.5px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-background",
                            ACTION_DOT[entry.action] ?? "bg-slate-400",
                          )}
                        />
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                          <span className="font-medium">
                            {ACTION_LABELS[entry.action] ?? entry.action}
                          </span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {fmtDateTime.format(entry.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {entry.actorEmail ?? "system"}
                        </p>
                        {detail && (
                          <p className="mt-0.5 text-muted-foreground">
                            {detail}
                          </p>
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
