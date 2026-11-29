"use client";

import { useFormState, useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FormState } from "@/platform/form";
import { changePassword } from "./actions";

const FIELDS = [
  { name: "current", label: "Current password", autoComplete: "current-password" },
  { name: "next", label: "New password", autoComplete: "new-password" },
  { name: "confirm", label: "Confirm new password", autoComplete: "new-password" },
] as const;

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full shadow-sm">
      {pending ? "Saving…" : "Save new password"}
    </Button>
  );
}

export function ChangePasswordForm() {
  const router = useRouter();
  const [state, formAction] = useFormState<FormState, FormData>(changePassword, {
    ok: false,
  });

  useEffect(() => {
    // The middleware reads the raw JWT, which still carries the old rotation
    // flag — sign in again with the new password to get a fresh token.
    if (state.ok) router.push("/signin");
  }, [state.ok, router]);

  return (
    <form action={formAction} className="space-y-4">
      {FIELDS.map((f) => (
        <div key={f.name} className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor={f.name}>
            {f.label}
          </label>
          <Input
            id={f.name}
            name={f.name}
            type="password"
            required
            autoComplete={f.autoComplete}
          />
          {state.fieldErrors?.[f.name] && (
            <p className="text-xs text-red-600">{state.fieldErrors[f.name]}</p>
          )}
        </div>
      ))}
      {state.error && !state.fieldErrors && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <Submit />
      <p className="text-xs text-muted-foreground">
        You&apos;ll sign in again with the new password afterwards.
      </p>
    </form>
  );
}
