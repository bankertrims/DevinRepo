import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, featureFlags } from "@repo/db";
import { getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { toggleFlag, updateRollout } from "./actions";

function envBadgeVariant(env: string) {
  if (env === "production") return "default" as const;
  if (env === "staging") return "warning" as const;
  return "secondary" as const;
}

export default async function FlagsPage() {
  const session = await getSession();
  const isAdmin = session?.user.role === "admin";
  const flags = await db.select().from(featureFlags).orderBy(asc(featureFlags.key));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Feature Flags</h1>
        <p className="text-sm text-muted-foreground">
          {isAdmin
            ? "Toggle flags and adjust rollout — every change is written to the audit log."
            : "Read-only view. Only admins can change flags."}
        </p>
      </div>

      <div className="grid gap-3">
        {flags.map((flag) => (
          <Card key={flag.id}>
            <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/flags/${flag.key}`}
                    className="font-mono text-sm font-medium hover:underline"
                  >
                    {flag.key}
                  </Link>
                  <Badge variant={envBadgeVariant(flag.environment)}>
                    {flag.environment}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{flag.description}</p>
              </div>

              {isAdmin ? (
                <>
                  <form action={toggleFlag} className="flex items-center gap-2">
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
                        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                        flag.enabled ? "bg-green-600" : "bg-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
                          flag.enabled ? "translate-x-6" : "translate-x-1",
                        )}
                      />
                    </button>
                    <span className="w-14 text-xs font-medium">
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
                      className="w-20"
                      aria-label={`Rollout percentage for ${flag.key}`}
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                    <Button type="submit" size="sm" variant="outline">
                      Save
                    </Button>
                  </form>
                </>
              ) : (
                <div className="flex items-center gap-4 text-sm">
                  <Badge variant={flag.enabled ? "success" : "outline"}>
                    {flag.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                  <span className="text-muted-foreground">
                    Rollout {flag.rolloutPct}%
                  </span>
                </div>
              )}

              <Link
                href={`/flags/${flag.key}`}
                className="text-sm text-muted-foreground hover:text-foreground hover:underline"
              >
                History →
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
