import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db, auditLogs, featureFlags } from "@repo/db";
import type { AuditLog } from "@repo/db";
import { Badge } from "@/components/ui/badge";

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

function envBadgeVariant(env: string) {
  if (env === "production") return "default" as const;
  if (env === "staging") return "warning" as const;
  return "secondary" as const;
}

export default async function FlagHistoryPage({
  params,
}: {
  params: { key: string };
}) {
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
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/flags"
          className="text-sm text-muted-foreground hover:underline"
        >
          ← All flags
        </Link>
        <h1 className="font-mono text-xl font-semibold">{flag.key}</h1>
        <p className="text-sm text-muted-foreground">{flag.description}</p>
        <div className="flex items-center gap-2 pt-1">
          <Badge variant={flag.enabled ? "success" : "outline"}>
            {flag.enabled ? "Enabled" : "Disabled"}
          </Badge>
          <Badge variant={envBadgeVariant(flag.environment)}>
            {flag.environment}
          </Badge>
          <span className="text-sm text-muted-foreground">
            Rollout {flag.rolloutPct}%
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Audit history</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No audit entries for this flag yet.
          </p>
        ) : (
          <ol className="relative ml-2 space-y-5 border-l pl-6">
            {entries.map((entry) => {
              const changes = changesOf(entry);
              return (
                <li key={entry.id} className="relative">
                  <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-background bg-primary" />
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-mono text-sm font-medium">
                      {entry.action}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      by {entry.actorEmail ?? "system"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                  {changes.length > 0 && (
                    <div className="mt-1 space-y-0.5 font-mono text-xs">
                      {changes.map((c) => (
                        <div key={c.field}>
                          <span className="text-muted-foreground">
                            {c.field}:
                          </span>{" "}
                          {c.before !== "—" && (
                            <>
                              <span className="text-destructive">
                                {c.before}
                              </span>{" "}
                              →{" "}
                            </>
                          )}
                          <span className="text-foreground">{c.after}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
