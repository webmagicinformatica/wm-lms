import { OrderByClassroom } from "@/lib/types";

/**
 * Horizontal bars: mirrors RevenueByCourseChart's layout/spec exactly
 * (labels-on-the-left, single hue, direct-labeled values) since it's the
 * same job -- magnitude by entity -- just for classrooms instead of courses.
 */
export function RevenueByClassroomChart({ data }: { data: OrderByClassroom[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">No classroom revenue yet.</p>;
  }

  const max = Math.max(...data.map((d) => Number(d.total_revenue)), 1);

  return (
    <div className="flex flex-col gap-2">
      {data.map((d) => {
        const widthPct = Math.max((Number(d.total_revenue) / max) * 100, 2);
        return (
          <div key={d.classroom_id} className="flex items-center gap-3">
            <span className="w-40 shrink-0 truncate text-sm text-foreground" title={d.classroom_title}>
              {d.classroom_title}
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
