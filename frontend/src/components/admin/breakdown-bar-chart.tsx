import { BreakdownItem } from "@/lib/types";

/**
 * Horizontal magnitude bars (enrollment_count), same shape as
 * revenue-by-course-chart: single hue, label on the left, value
 * direct-labeled on the right, native-title hover. Adds a table-view
 * fallback per the dataviz skill's accessibility requirement.
 */
export function BreakdownBarChart({
  data,
  emptyLabel,
}: {
  data: BreakdownItem[];
  emptyLabel: string;
}) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">{emptyLabel}</p>;
  }

  const max = Math.max(...data.map((d) => d.enrollment_count), 1);

  return (
    <div>
      <div className="flex flex-col gap-2">
        {data.map((d) => {
          const widthPct = Math.max((d.enrollment_count / max) * 100, 2);
          return (
            <div key={d.id} className="flex items-center gap-3">
              <span className="w-32 shrink-0 truncate text-sm text-foreground" title={d.label}>
                {d.label}
              </span>
              <div className="h-4 flex-1 rounded bg-background">
                <div
                  className="h-4 rounded bg-accent"
                  style={{ width: `${widthPct}%` }}
                  title={`${d.enrollment_count} enrolled, ${d.completion_rate_percent}% completed`}
                />
              </div>
              <span className="w-32 shrink-0 text-right text-xs text-muted">
                {d.enrollment_count} · {d.completion_rate_percent}% done
              </span>
            </div>
          );
        })}
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-muted hover:text-foreground">View as table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="border-b border-border text-muted">
              <th className="py-1 font-medium">Name</th>
              <th className="py-1 font-medium">Enrollments</th>
              <th className="py-1 font-medium">Completion</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.id} className="border-b border-border last:border-0">
                <td className="py-1">{d.label}</td>
                <td className="py-1">{d.enrollment_count}</td>
                <td className="py-1">{d.completion_rate_percent}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
