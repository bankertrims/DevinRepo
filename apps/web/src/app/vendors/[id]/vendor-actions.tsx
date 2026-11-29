"use client";

import { useEffect, useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Check, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FormState } from "@/platform/form";
import { addVendorNote, decideVendor } from "../actions";

const DECISIONS = [
  {
    key: "approved" as const,
    label: "Approve",
    icon: Check,
    className: "bg-emerald-600 text-white hover:bg-emerald-700",
  },
  {
    key: "rejected" as const,
    label: "Reject",
    icon: CircleAlert,
    className: "bg-red-600 text-white hover:bg-red-700",
  },
];

export function VendorActions({ vendorId }: { vendorId: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, decision: "approved" | "rejected") {
    if (busy) return;
    setBusy(key);
    setError(null);
    try {
      const res = await decideVendor(vendorId, decision);
      if (!res.ok) setError(res.error ?? "Action failed");
    } catch {
      setError("Action failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Decision
        </p>
        <div className="flex flex-wrap gap-2">
          {DECISIONS.map((d) => {
            const Icon = d.icon;
            return (
              <Button
                key={d.key}
                disabled={busy !== null}
                onClick={() => run(d.key, d.key)}
                className={cn(
                  "shadow-sm transition-all hover:-translate-y-px hover:shadow",
                  d.className,
                )}
              >
                <Icon className="h-4 w-4" />
                {busy === d.key ? `${d.label.slice(0, -1)}ing…` : d.label}
              </Button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

function NoteSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending} className="shadow-sm">
      {pending ? "Adding…" : "Add note"}
    </Button>
  );
}

export function NoteForm({ vendorId }: { vendorId: string }) {
  const [state, formAction] = useFormState<FormState, FormData>(
    addVendorNote.bind(null, vendorId),
    { ok: false },
  );
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={formAction} className="space-y-2.5 border-t pt-4">
      <textarea
        name="note"
        required
        rows={3}
        maxLength={1000}
        placeholder="Add an onboarding note for the audit trail…"
        className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      />
      {state.fieldErrors?.note && (
        <p className="text-xs text-red-600">{state.fieldErrors.note}</p>
      )}
      {state.error && !state.fieldErrors && (
        <p className="text-xs text-red-600">{state.error}</p>
      )}
      <NoteSubmit />
    </form>
  );
}
