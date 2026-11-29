import * as React from "react";
import { cn } from "@/lib/utils";

const tones = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
  blue: "bg-blue-50 text-blue-700 ring-blue-600/20",
  zinc: "bg-zinc-100 text-zinc-600 ring-zinc-500/20",
  red: "bg-red-50 text-red-700 ring-red-600/20",
} as const;

export type Tone = keyof typeof tones;

export const toneDots: Record<Tone, string> = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  violet: "bg-violet-500",
  blue: "bg-blue-500",
  zinc: "bg-zinc-400",
  red: "bg-red-500",
};

/** Soft ring-inset chip — Linear/Vercel-style status pill. */
export function Pill({
  tone,
  className,
  children,
}: {
  tone: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
