/**
 * Generic placeholder for admin/student pages while their server data loads:
 * a title bar, a row of stat tiles and a content block. `padding` must match
 * the pages' own <main> padding so nothing jumps when the real page swaps in.
 */
export function DashboardSkeleton({ padding }: { padding: string }) {
  return (
    <main
      aria-busy="true"
      aria-label="Loading"
      className={`flex w-full flex-1 animate-pulse flex-col gap-6 ${padding}`}
    >
      <div className="flex flex-col gap-2">
        <div className="h-7 w-56 rounded-md bg-border/60" />
        <div className="h-4 w-80 max-w-full rounded-md bg-border/40" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-20 rounded-xl border border-border bg-surface" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-64 rounded-xl border border-border bg-surface lg:col-span-2" />
        <div className="h-64 rounded-xl border border-border bg-surface" />
      </div>
    </main>
  );
}
