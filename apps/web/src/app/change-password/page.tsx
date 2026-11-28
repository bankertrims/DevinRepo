import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { getSession } from "@/lib/auth";
import { ChangePasswordForm } from "./form";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const session = await getSession();
  if (!session?.user) redirect("/signin");

  return (
    <div className="mx-auto max-w-md pt-16">
      <div className="rounded-xl border bg-card shadow-card">
        <div className="border-b px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
              <KeyRound className="h-4 w-4" />
            </span>
            <h1 className="text-lg font-semibold tracking-tight">
              Set a new password
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {session.user.mustRotatePassword
              ? "Your account was provisioned with an initial password. Choose a new one to continue."
              : "Change your account password."}
          </p>
        </div>
        <div className="px-6 py-5">
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
