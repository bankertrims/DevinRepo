"use client";

import { useEffect, useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Check, CircleAlert, TriangleAlert, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FormState } from "@/platform/form";
import {
  addCaseNote,
  assignReviewer,
  setCaseStatus,
  type Decision,
} from "../actions";

type Reviewer = { id: string; name: string };

const DECISIONS: {
  key: Decision;
  label: string;
  icon: typeof Check;
  className: string;
}[] = [
  {
    key: "approved",
    label: "Approve",
    icon: Check,
    className: "bg-emerald-600 text-white hover:bg-emerald-700",
  },
  {
    key: "rejected",
    label: "Reject",
    icon: CircleAlert,
    className: "bg-red-600 text-white hover:bg-red-700",
  },
  {
    key: "escalated",
    label: "Escalate",
    icon: TriangleAlert,
    className: "bg-amber-500 text-white hover:bg-amber-600",
  },
];

export function CaseActions({
  caseId,
  status,
  reviewers,
  assignedReviewerId,
}: {
  caseId: string;
  status: "pending" | "approved" | "rejected" | "escalated";
  reviewers: Reviewer[];
  assignedReviewerId: string | null;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, fn: () => Promise<FormState>) {
    if (busy) return;
    setBusy(key);
    setError(null);
    try {
      const res = await fn();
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
            const active = status === d.key;
            const Icon = d.icon;
            return (
              <Button
                key={d.key}
                disabled={busy !== null || active}
                onClick={() => run(d.key, () => setCaseStatus(caseId, d.key))}
                className={cn(
                  "shadow-sm transition-all hover:-translate-y-px hover:shadow",
                  active
                    ? "border border-input bg-muted text-muted-foreground"
                    : d.className,
                )}
              >
                <Icon className="h-4 w-4" />
                {busy === d.key ? `${d.label.slice(0, -1)}ing…` : d.label}
                {active && " ✓"}
              </Button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground"
          htmlFor="assignee"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Assigned reviewer
        </label>
        <select
          id="assignee"
          className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
          value={assignedReviewerId ?? ""}
          disabled={busy !== null}
          onChange={(e) =>
            run("assign", () => assignReviewer(caseId, e.target.value || null))
          }
        >
          <option value="">Unassigned</option>
          {reviewers.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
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

export function NoteForm({ caseId }: { caseId: string }) {
  const [state, formAction] = useFormState<FormState, FormData>(
    addCaseNote.bind(null, caseId),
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
        placeholder="Add a note for the audit trail…"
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
