"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { ShieldCheck, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/auth";

const links = [
  { href: "/kyc", label: "KYC Queue" },
  { href: "/refunds", label: "Refunds" },
  { href: "/vendors", label: "Vendors" },
  { href: "/assets", label: "Assets" },
  { href: "/flags", label: "Feature Flags" },
  { href: "/audit", label: "Audit Log" },
];

const roleStyles: Record<Role, string> = {
  admin: "bg-violet-100 text-violet-700",
  reviewer: "bg-sky-100 text-sky-700",
  viewer: "bg-slate-100 text-slate-600",
};

export function Nav({ userName, role }: { userName: string; role: Role }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-white">
              <ShieldCheck className="h-4 w-4" />
            </span>
            Ops Console
          </Link>
          <nav className="flex items-center gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  pathname.startsWith(l.href) &&
                    "bg-primary/10 text-primary hover:bg-primary/10",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">{userName}</span>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
              roleStyles[role],
            )}
          >
            {role}
          </span>
          <button
            onClick={() => signOut({ callbackUrl: "/signin" })}
            className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
