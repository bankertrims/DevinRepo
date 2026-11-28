"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/auth";

const links = [
  { href: "/kyc", label: "KYC Queue" },
  { href: "/refunds", label: "Refunds" },
  { href: "/flags", label: "Feature Flags" },
  { href: "/audit", label: "Audit Log" },
];

export function Nav({ userName, role }: { userName: string; role: Role }) {
  const pathname = usePathname();
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold">
            Ops Console
          </Link>
          <nav className="flex items-center gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground",
                  pathname.startsWith(l.href) && "bg-accent text-foreground",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">
            {userName} · <span className="font-medium capitalize">{role}</span>
          </span>
          <button
            onClick={() => signOut({ callbackUrl: "/signin" })}
            className="rounded-md border px-2.5 py-1 text-xs hover:bg-accent"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
