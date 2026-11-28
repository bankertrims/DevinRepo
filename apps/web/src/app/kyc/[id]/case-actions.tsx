"use client";

import { useEffect, useRef, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/platform/form";
import {
  addCaseNote,
  assignReviewer,
  setCaseStatus,
  type Decision,
} from "../actions";

type Reviewer = { id: string; name: string };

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

  const decisions: { key: Decision; label: string; variant: "default" | "destructive" | "outline" }[] = [
    { key: "approved", label: "Approve", variant: "default" },
    { key: "rejected", label: "Reject", variant: "destructive" },
    { key: "escalated", label: "Escalate", variant: "outline" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {decisions.map((d) => (
          <Button
            key={d.key}
            variant={d.variant}
            disabled={busy !== null || status === d.key}
            onClick={() => run(d.key, () => setCaseStatus(caseId, d.key))}
          >
            {busy === d.key ? `${d.label.slice(0, -1)}ing…` : d.label}
            {status === d.key && " ✓"}
          </Button>
        ))}
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium" htmlFor="assignee">
          Assigned reviewer
        </label>
        <select
          id="assignee"
          className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-50"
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

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function NoteSubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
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
    <form ref={ref} action={formAction} className="space-y-2 border-t pt-3">
      <textarea
        name="note"
        required
        rows={3}
        maxLength={1000}
        placeholder="Add a note for the audit trail…"
        className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      />
      {state.fieldErrors?.note && (
        <p className="text-xs text-destructive">{state.fieldErrors.note}</p>
      )}
      {state.error && !state.fieldErrors && (
        <p className="text-xs text-destructive">{state.error}</p>
      )}
      <NoteSubmit />
    </form>
  );
}
