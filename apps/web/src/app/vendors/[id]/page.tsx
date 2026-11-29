import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  Building2,
  History,
  ShieldCheck,
  StickyNote,
} from "lucide-react";
import { db, auditLogs, vendors } from "@repo/db";
import { getSession } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { NoteForm, VendorActions } from "./vendor-actions";

export const dynamic = "force-dynamic";

const STATUS_BADGE = {
  pending: "border-amber-500/30 bg-amber-500/15 text-amber-700",
  approved: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700",
  rejected: "border-red-500/30 bg-red-500/15 text-red-700",
} as const;

const CATEGORY_BADGE = {
  software: "border-indigo-500/30 bg-indigo-500/10 text-indigo-700",
  services: "border-sky-500/30 bg-sky-500/10 text-sky-700",
  hardware: "border-violet-500/30 bg-violet-500/10 text-violet-700",
} as const;

const RISK_BADGE = {
  low: "border-slate-400/30 bg-slate-500/10 text-slate-600",
  medium: "border-amber-500/30 bg-amber-500/15 text-amber-700",
  high: "border-red-500/30 bg-red-500/15 text-red-700",
} as const;

const ACTION_LABELS: Record<string, string> = {
  "vendor.created": "Onboarding started",
  "vendor.approved": "Vendor approved",
  "vendor.rejected": "Vendor rejected",
  "vendor.note_added": "Note added",
};

const ACTION_DOT: Record<string, string> = {
  "vendor.created": "bg-slate-400",
  "vendor.approved": "bg-emerald-500",
  "vendor.rejected": "bg-red-500",
  "vendor.note_added": "bg-blue-500",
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
  const entries: NoteEntry[] = [];
  for (const line of notes.split("\n")) {
    const last = entries[entries.length - 1];
    if (last && line.startsWith("\t")) {
      last.text += `\n${line.slice(1)}`;
      continue;
    }
    if (!line) continue;
    const m = line.match(/^\[(.+?)\] ([^:]+): ([\s\S]*)$/);
    if (m) {
      const when = new Date(m[1]);
      entries.push({
        when: isNaN(when.getTime()) ? null : when,
        author: m[2],
        text: m[3],
      });
    } else {
      entries.push({ when: null, author: null, text: line });
    }
  }
  return entries;
}

function auditDetail(entry: {
  action: string;
  before: unknown;
  after: unknown;
}): string | null {
  const before = (entry.before ?? null) as Record<string, unknown> | null;
  const after = (entry.after ?? null) as Record<string, unknown> | null;
  if (before?.status && after?.status) {
    return `Status: ${before.status} → ${after.status}`;
  }
  if (entry.action === "vendor.note_added" && typeof after?.note === "string") {
    return after.note.length > 120 ? `${after.note.slice(0, 120)}…` : after.note;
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
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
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

export default async function VendorDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getSession();
  if (!session?.user) redirect("/signin");

  const vendor = await db.query.vendors.findFirst({
    where: eq(vendors.id, params.id),
  });
  if (!vendor) notFound();

  const timeline = await db
    .select()
    .from(auditLogs)
    .where(and(eq(auditLogs.entity, "vendor"), eq(auditLogs.entityId, vendor.id)))
    .orderBy(desc(auditLogs.createdAt));

  const notes = parseNotes(vendor.notes);
  const canAct =
    session.user.role === "admin" || session.user.role === "reviewer";
  const showActions = canAct && vendor.status === "pending";

  return (
    <div>
      {/* sticky vendor header */}
      <div className="sticky top-0 z-20 -mx-4 border-b bg-background/80 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/vendors"
              aria-label="Back to vendors"
              className="rounded-full border bg-card p-1.5 shadow-sm transition-colors hover:bg-accent"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="truncate text-lg font-semibold tracking-tight">
                  {vendor.name}
                </h1>
                <Badge
                  variant="outline"
                  className={cn("capitalize", STATUS_BADGE[vendor.status])}
                >
                  {vendor.status}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn("capitalize", RISK_BADGE[vendor.riskTier])}
                >
                  {vendor.riskTier} risk
                </Badge>
                <Badge
                  variant="outline"
                  className={cn("capitalize", CATEGORY_BADGE[vendor.category])}
                >
                  {vendor.category}
                </Badge>
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {vendor.contactEmail} · vendor {vendor.id.slice(0, 8)}
              </p>
            </div>
          </div>
          <div className="hidden text-right text-xs leading-5 text-muted-foreground sm:block">
            <div>Created {fmtDateTime.format(vendor.createdAt)}</div>
            <div>Updated {fmtDateTime.format(vendor.updatedAt)}</div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* left: vendor facts */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="shadow-sm transition-shadow hover:shadow">
            <CardHeader>
              <SectionTitle icon={Building2}>Vendor details</SectionTitle>
            </CardHeader>
            <CardContent>
              <dl>
                <Fact label="Name">{vendor.name}</Fact>
                <Fact label="Category">
                  <span className="capitalize">{vendor.category}</span>
                </Fact>
                <Fact label="Contact email">{vendor.contactEmail}</Fact>
                <Fact label="Status">
                  <span className="capitalize">{vendor.status}</span>
                </Fact>
                <Fact label="Risk tier">
                  <span className="capitalize">{vendor.riskTier}</span>
                </Fact>
                <Fact label="Created">
                  {fmtDateTime.format(vendor.createdAt)}
                </Fact>
                <Fact label="Last updated">
                  {fmtDateTime.format(vendor.updatedAt)}
                </Fact>
              </dl>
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
                <VendorActions vendorId={vendor.id} />
              </CardContent>
            </Card>
          )}

          <Card className="shadow-sm transition-shadow hover:shadow">
            <CardHeader>
              <SectionTitle
                icon={StickyNote}
                hint={`${notes.length} note${notes.length === 1 ? "" : "s"}`}
              >
                Notes
              </SectionTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {notes.length === 0 ? (
                <EmptyState>
                  No notes yet{canAct ? " — add the first one below." : "."}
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
              {canAct && <NoteForm vendorId={vendor.id} />}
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
                <EmptyState>No audit entries for this vendor yet.</EmptyState>
              ) : (
                <ol className="relative ml-1.5 space-y-5 border-l pl-5">
                  {timeline.map((entry) => {
                    const detail = auditDetail(entry);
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
