export default function KycQueueLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-7 w-56 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-8 w-28 animate-pulse rounded-full bg-muted"
          />
        ))}
      </div>
      <div className="rounded-xl border bg-card p-4 shadow-sm">
        <div className="space-y-3">
          <div className="h-9 w-full animate-pulse rounded-md bg-muted" />
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-10 w-full animate-pulse rounded-md bg-muted/70"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
