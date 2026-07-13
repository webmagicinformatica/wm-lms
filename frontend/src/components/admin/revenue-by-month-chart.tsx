import { OrderByMonth } from "@/lib/types";

/**
 * Single-series magnitude-over-time: one consistent mark color (no
 * categorical palette needed — that's only for multi-series identity).
 * Server-rendered, no client JS: hover detail via native `title` tooltips
 * rather than a custom interactive layer.
 */
export function RevenueByMonthChart({ data }: { data: OrderByMonth[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">No revenue data yet.</p>;
  }

  const max = Math.max(...data.map((d) => Number(d.total_revenue)), 1);

  return (
    <div>
      <div className="flex h-40 items-end gap-2 border-b border-border">
        {data.map((d) => {
          const heightPct = Math.max((Number(d.total_revenue) / max) * 100, 2);
          return (
            <div
              key={d.month}
              className="flex-1 rounded-t bg-accent"
              style={{ height: `${heightPct}%` }}
              title={`${d.month}: ₹${d.total_revenue} (${d.order_count} orders)`}
            />
          );
        })}
      </div>
      <div className="mt-1 flex gap-2">
        {data.map((d) => (
          <span key={d.month} className="flex-1 text-center text-xs text-muted">
            {d.month}
          </span>
        ))}
      </div>
    </div>
  );
}
