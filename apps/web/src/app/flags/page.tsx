import Link from "next/link";
import { asc } from "drizzle-orm";
import { History } from "lucide-react";
import { db, featureFlags } from "@repo/db";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Pill, type Tone } from "@/components/pill";
import { toggleFlag, updateRollout } from "./actions";

const envTones: Record<string, Tone> = {
  production: "blue",
  staging: "amber",
};

function envTone(env: string): Tone {
  return envTones[env] ?? "zinc";
}

function StatePill({ enabled }: { enabled: boolean }) {
  return (
    <Pill tone={enabled ? "emerald" : "zinc"}>
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          enabled ? "bg-emerald-500" : "bg-zinc-400",
        )}
      />
      {enabled ? "Enabled" : "Disabled"}
    </Pill>
  );
}

function RolloutMeter({ pct, enabled }: { pct: number; enabled: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-28 overflow-hidden rounded-full bg-zinc-200">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            enabled ? "bg-emerald-500" : "bg-zinc-300",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs tabular-nums text-muted-foreground">
        {pct}% rollout
      </span>
    </div>
  );
}

export default async function FlagsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/signin");
  const isAdmin = session?.user.role === "admin";
  const flags = await db.select().from(featureFlags).orderBy(asc(featureFlags.key));
  const enabledCount = flags.filter((f) => f.enabled).length;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Feature Flags</h1>
          <span className="text-xs tabular-nums text-muted-foreground">
            {flags.length} flags · {enabledCount} enabled
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          {isAdmin
            ? "Toggle flags and adjust rollout — every change is written to the audit log."
            : "Read-only view. Only admins can change flags."}
        </p>
      </div>

      <div className="grid gap-3">
        {flags.map((flag) => (
          <Card
            key={flag.id}
            className="transition-shadow duration-200 hover:shadow-md"
          >
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 px-5 py-4">
              <div className="min-w-0 basis-full md:flex-1">
                <div className="flex items-center gap-2.5">
                  <Link
                    href={`/flags/${flag.key}`}
                    className="font-mono text-sm font-semibold tracking-tight transition-colors hover:text-blue-700 hover:underline"
                  >
                    {flag.key}
                  </Link>
                  <Pill tone={envTone(flag.environment)}>{flag.environment}</Pill>
                </div>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                  {flag.description}
                </p>
                <div className="mt-2.5">
                  <RolloutMeter pct={flag.rolloutPct} enabled={flag.enabled} />
                </div>
              </div>

              {isAdmin ? (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <form action={toggleFlag} className="flex items-center gap-2.5">
                    <input type="hidden" name="id" value={flag.id} />
                    <input
                      type="hidden"
                      name="enabled"
                      value={String(!flag.enabled)}
                    />
                    <button
                      type="submit"
                      role="switch"
                      aria-checked={flag.enabled}
                      aria-label={`Toggle ${flag.key}`}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:ring-offset-2",
                        flag.enabled
                          ? "bg-emerald-500 hover:bg-emerald-600"
                          : "bg-zinc-200 hover:bg-zinc-300",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200",
                          flag.enabled ? "translate-x-6" : "translate-x-1",
                        )}
                      />
                    </button>
                    <span
                      className={cn(
                        "w-16 text-xs font-medium",
                        flag.enabled ? "text-emerald-700" : "text-zinc-500",
                      )}
                    >
                      {flag.enabled ? "Enabled" : "Disabled"}
                    </span>
                  </form>

                  <form action={updateRollout} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={flag.id} />
                    <Input
                      type="number"
                      name="rolloutPct"
                      min={0}
                      max={100}
                      step={1}
                      defaultValue={flag.rolloutPct}
                      required
                      className="w-20 text-center tabular-nums"
                      aria-label={`Rollout percentage for ${flag.key}`}
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                    <Button type="submit" size="sm" variant="outline">
                      Save
                    </Button>
                  </form>

                  <Link
                    href={`/flags/${flag.key}`}
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <History className="h-3.5 w-3.5" />
                    History
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-5">
                  <StatePill enabled={flag.enabled} />
                  <Link
                    href={`/flags/${flag.key}`}
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <History className="h-3.5 w-3.5" />
                    History
                  </Link>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
