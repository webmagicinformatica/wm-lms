export function CatalogSkeleton({ tiles = 6 }: { tiles?: number }) {
  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-12">
          <div className="h-9 w-80 max-w-full animate-pulse rounded-md bg-background" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded-md bg-background" />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
        <div className="flex gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-8 w-28 animate-pulse rounded-full bg-surface" />
          ))}
        </div>
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: tiles }).map((_, i) => (
            <li key={i} className="overflow-hidden rounded-xl border border-border bg-surface">
              <div className="h-28 w-full animate-pulse bg-background" />
              <div className="flex flex-col gap-2 p-5">
                <div className="h-4 w-24 animate-pulse rounded-full bg-background" />
                <div className="h-5 w-3/4 animate-pulse rounded-md bg-background" />
                <div className="h-4 w-1/2 animate-pulse rounded-md bg-background" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
