"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { BadgeCheck, Undo2, Flag, History, Package, Building2, LogOut } from "lucide-react";
import type { Role } from "@/lib/auth";

const sections = [
  { href: "/kyc", label: "KYC Queue", icon: BadgeCheck, area: "Identity operations" },
  { href: "/refunds", label: "Refunds", icon: Undo2, area: "Payments control room" },
  { href: "/flags", label: "Feature Flags", icon: Flag, area: "Release controls" },
  { href: "/vendors", label: "Vendors", icon: Building2, area: "Procurement" },
  { href: "/assets", label: "Assets", icon: Package, area: "Asset management" },
  { href: "/audit", label: "Audit Log", icon: History, area: "Decision history" },
];

export function Nav({ userName, role }: { userName: string; role: Role }) {
  const pathname = usePathname();
  const index = sections.findIndex(({ href }) => pathname === href || pathname.startsWith(href + "/"));
  return (
    <>
      <header className="console-top">
        <div className="console-bar">
          <Link href="/" className="console-brand" aria-label="Ops Console home">
            <svg aria-hidden="true" viewBox="0 0 32 32" width="28" height="28" fill="currentColor"><path d="M2 25 13 5h5L7 25zm10 0L23 5h5L17 25zm10 0 6-11v11z"/></svg>
            Ops Console
          </Link>
          <nav aria-label="Workspaces" className="console-nav">
            {sections.map(({ href, label, icon: Icon }, i) => (
              <Link href={href} key={href} aria-current={i === index ? "page" : undefined}><Icon size={15} aria-hidden="true"/>{label}</Link>
            ))}
          </nav>
          <div className="console-account">
            <span className="console-avatar" aria-hidden="true">{userName.trim().slice(0, 2).toUpperCase()}</span>
            <span className="hidden leading-tight md:block">{userName}<small className="block capitalize text-muted-foreground">{role}</small></span>
            <button type="button" title="Sign out" aria-label="Sign out" onClick={() => signOut({ callbackUrl: "/signin" })}><LogOut size={16}/></button>
          </div>
        </div>
      </header>
      <div className="console-context"><span className="signal-line"/>{sections[index]?.area ?? "Account settings"}<span className="text-muted-foreground">/ {String(index + 1).padStart(2, "0")}</span></div>
    </>
  );
}
