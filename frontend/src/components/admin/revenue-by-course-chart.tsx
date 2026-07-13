import { OrderByCourse } from "@/lib/types";

/**
 * Horizontal bars: course titles are long, so labels-on-the-left avoids
 * rotated/truncated x-axis labels. Single hue (magnitude only, no category
 * identity needed). Value is direct-labeled on every row, so the numbers
 * aren't locked inside the visual encoding alone.
 */
export function RevenueByCourseChart({ data }: { data: OrderByCourse[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">No revenue data yet.</p>;
  }

  const max = Math.max(...data.map((d) => Number(d.total_revenue)), 1);

  return (
    <div className="flex flex-col gap-2">
      {data.map((d) => {
        const widthPct = Math.max((Number(d.total_revenue) / max) * 100, 2);
        return (
          <div key={d.course_id} className="flex items-center gap-3">
            <span className="w-40 shrink-0 truncate text-sm text-foreground" title={d.course_title}>
              {d.course_title}
            </span>
            <div className="h-4 flex-1 rounded bg-background">
              <div
                className="h-4 rounded bg-accent"
                style={{ width: `${widthPct}%` }}
                title={`₹${d.total_revenue} (${d.order_count} orders)`}
              />
            </div>
            <span className="w-28 shrink-0 text-right text-xs text-muted">
              ₹{d.total_revenue} ({d.order_count})
            </span>
          </div>
        );
      })}
    </div>
  );
}
