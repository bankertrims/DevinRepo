import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db, auditLogs, featureFlags } from "@repo/db";
import type { AuditLog } from "@repo/db";
import { getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Pill, toneDots, type Tone } from "@/components/pill";
import { Actor } from "@/components/actor";

function formatDateTime(d: Date) {
  return `${d.toLocaleString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })} UTC`;
}

function fmtValue(v: unknown) {
  if (v === undefined || v === null) return "—";
  if (typeof v === "boolean") return v ? "true" : "false";
  return String(v);
}

function changesOf(entry: AuditLog) {
  const before = (entry.before ?? {}) as Record<string, unknown>;
  const after = (entry.after ?? {}) as Record<string, unknown>;
  const fields = Array.from(
    new Set([...Object.keys(before), ...Object.keys(after)]),
  );
  return fields.map((field) => ({
    field,
    before: fmtValue(before[field]),
    after: fmtValue(after[field]),
  }));
}

const actionTones: Record<string, Tone> = {
  "feature_flag.created": "blue",
  "feature_flag.toggled": "violet",
  "feature_flag.rollout_updated": "amber",
};

function actionTone(action: string): Tone {
  return actionTones[action] ?? "zinc";
}

const envTones: Record<string, Tone> = {
  production: "blue",
  staging: "amber",
};

function envTone(env: string): Tone {
  return envTones[env] ?? "zinc";
}

export default async function FlagHistoryPage({
  params,
}: {
  params: { key: string };
}) {
  const session = await getSession();
  if (!session?.user) redirect("/signin");
  const flag = await db.query.featureFlags.findFirst({
    where: eq(featureFlags.key, params.key),
  });
  if (!flag) notFound();

  const entries = await db
    .select()
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.entity, "feature_flag"),
        eq(auditLogs.entityId, flag.id),
      ),
    )
    .orderBy(desc(auditLogs.createdAt));

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <Link
          href="/flags"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All flags
        </Link>
        <div className="space-y-2">
          <h1 className="font-mono text-2xl font-semibold tracking-tight">
            {flag.key}
          </h1>
          <p className="max-w-2xl text-sm leading-5 text-muted-foreground">
            {flag.description}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Pill tone={flag.enabled ? "emerald" : "zinc"}>
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  flag.enabled ? "bg-emerald-500" : "bg-zinc-400",
                )}
              />
              {flag.enabled ? "Enabled" : "Disabled"}
            </Pill>
            <Pill tone={envTone(flag.environment)}>{flag.environment}</Pill>
            <Pill tone="zinc" className="tabular-nums">
              {flag.rolloutPct}% rollout
            </Pill>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex items-baseline gap-3">
          <h2 className="text-base font-semibold">Audit history</h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {entries.length} {entries.length === 1 ? "entry" : "entries"}
          </span>
        </div>
        {entries.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            No audit entries for this flag yet.
          </Card>
        ) : (
          <ol className="relative ml-2 space-y-4 border-l-2 border-zinc-200 pl-8">
            {entries.map((entry) => {
              const tone = actionTone(entry.action);
              const changes = changesOf(entry);
              return (
                <li key={entry.id} className="relative">
                  <span
                    className={cn(
                      "absolute -left-[41px] top-5 h-4 w-4 rounded-full border-[3px] border-background shadow-sm",
                      toneDots[tone],
                    )}
                  />
                  <Card className="p-4 transition-shadow duration-200 hover:shadow-md">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <Pill tone={tone} className="font-mono">
                        {entry.action}
                      </Pill>
                      <Actor email={entry.actorEmail ?? "system"} />
                      <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                        {formatDateTime(entry.createdAt)}
                      </span>
                    </div>
                    {changes.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-t pt-3">
                        {changes.map((c) => (
                          <div
                            key={c.field}
                            className="flex items-center gap-1.5 font-mono text-xs"
                          >
                            <span className="text-muted-foreground">
                              {c.field}
                            </span>
                            {c.before !== "—" && (
                              <>
                                <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-red-700 ring-1 ring-inset ring-red-600/10">
                                  {c.before}
                                </span>
                                <span className="text-zinc-400">→</span>
                              </>
                            )}
                            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/10">
                              {c.after}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
