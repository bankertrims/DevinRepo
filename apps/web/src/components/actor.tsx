function initials(email: string) {
  const local = email.split("@")[0];
  const parts = local.split(/[._-]/).filter(Boolean);
  return (parts.length > 1
    ? parts[0][0] + parts[1][0]
    : local.slice(0, 2)
  ).toUpperCase();
}

/** Actor chip: initials avatar + email, used wherever audit entries are shown. */
export function Actor({ email }: { email: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[9px] font-semibold text-zinc-600">
        {initials(email)}
      </span>
      <span className="text-sm text-muted-foreground">{email}</span>
    </span>
  );
}
