export default function KycCaseLoading() {
  return (
    <div>
      <div className="sticky top-0 z-20 -mx-4 border-b bg-background/80 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
          <div className="space-y-2">
            <div className="h-5 w-48 animate-pulse rounded-md bg-muted" />
            <div className="h-3 w-64 animate-pulse rounded-md bg-muted" />
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
          <div className="h-72 animate-pulse rounded-lg border bg-muted/40" />
          <div className="h-36 animate-pulse rounded-lg border bg-muted/40" />
        </div>
        <div className="space-y-6 lg:col-span-3">
          <div className="h-44 animate-pulse rounded-lg border bg-muted/40" />
          <div className="h-56 animate-pulse rounded-lg border bg-muted/40" />
          <div className="h-72 animate-pulse rounded-lg border bg-muted/40" />
        </div>
      </div>
    </div>
  );
}
