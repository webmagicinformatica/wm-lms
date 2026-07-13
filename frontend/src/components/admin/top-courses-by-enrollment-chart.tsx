import { TopCourseByEnrollment } from "@/lib/types";

/**
 * Horizontal bars, same shape as RevenueByCourseChart: long course titles
 * on the left, magnitude (enrollment count) as bar width, completion rate
 * direct-labeled alongside since it isn't encoded in the bar itself.
 */
export function TopCoursesByEnrollmentChart({ data }: { data: TopCourseByEnrollment[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">No enrollment data yet.</p>;
  }

  const max = Math.max(...data.map((d) => d.enrollment_count), 1);

  return (
    <div className="flex flex-col gap-2">
      {data.map((d) => {
        const widthPct = Math.max((d.enrollment_count / max) * 100, 2);
        return (
          <div key={d.course_id} className="flex items-center gap-3">
            <span className="w-40 shrink-0 truncate text-sm text-foreground" title={d.course_title}>
              {d.course_title}
            </span>
            <div className="h-4 flex-1 rounded bg-background">
              <div
                className="h-4 rounded bg-accent"
                style={{ width: `${widthPct}%` }}
                title={`${d.enrollment_count} enrollments, ${d.completion_rate_percent}% completed`}
              />
            </div>
            <span className="w-36 shrink-0 text-right text-xs text-muted">
              {d.enrollment_count} enrolled · {d.completion_rate_percent}% done
            </span>
          </div>
        );
      })}
    </div>
  );
}
