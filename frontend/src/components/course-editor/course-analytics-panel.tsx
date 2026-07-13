import { CourseAnalytics } from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";
import { SourceDonutChart } from "@/components/admin/source-donut-chart";

/**
 * Per-lesson completion as horizontal bars -- same shape as
 * RevenueByCourseChart/TopCoursesByEnrollmentChart: label on the left,
 * magnitude as bar width, rate direct-labeled on the right.
 */
function LessonCompletionChart({ data }: { data: CourseAnalytics["per_lesson_completion"] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">No lessons in this course yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {data.map((row) => (
        <div key={row.lesson_id} className="flex items-center gap-3">
          <span className="w-40 shrink-0 truncate text-sm text-foreground" title={row.lesson_title}>
            {row.lesson_title}
          </span>
          <div className="h-4 flex-1 rounded bg-background">
            <div
              className="h-4 rounded bg-accent"
              style={{ width: `${Math.max(row.completion_rate_percent, 2)}%` }}
              title={`${row.completion_count} completed (${row.completion_rate_percent}%)`}
            />
          </div>
          <span className="w-24 shrink-0 text-right text-xs text-muted">
            {row.completion_rate_percent}%
          </span>
        </div>
      ))}
    </div>
  );
}

export function CourseAnalyticsPanel({ analytics }: { analytics: CourseAnalytics }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-4">
        <StatTile label="Total enrollments" value={String(analytics.total_enrollments)} />
        <StatTile label="Active enrollments" value={String(analytics.active_enrollments)} />
        <StatTile label="Students completed" value={String(analytics.students_completed)} />
        <StatTile label="Completion rate" value={`${analytics.completion_rate_percent}%`} />
        <StatTile label="At-risk students" value={String(analytics.at_risk_students)} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-md border border-border p-4">
          <h3 className="mb-4 text-base font-semibold">Completion by lesson</h3>
          <LessonCompletionChart data={analytics.per_lesson_completion} />
        </section>

        <section className="rounded-md border border-border p-4">
          <h3 className="mb-4 text-base font-semibold">Enrollments by source</h3>
          <SourceDonutChart data={analytics.by_source} />
        </section>
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="text-base font-semibold">Top students</h3>
        {analytics.top_students.length === 0 ? (
          <p className="text-sm text-muted">No enrollments yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 font-medium">Student</th>
                <th className="py-2 font-medium">Email</th>
                <th className="py-2 font-medium">Lessons completed</th>
                <th className="py-2 font-medium">Completion</th>
              </tr>
            </thead>
            <tbody>
              {analytics.top_students.map((row, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  <td className="py-2">{row.user_name}</td>
                  <td className="py-2 text-muted">{row.user_email}</td>
                  <td className="py-2 text-muted">{row.lessons_completed}</td>
                  <td className="py-2 text-muted">{row.completion_rate_percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-base font-semibold">Recent enrollments</h3>
        {analytics.recent_enrollments.length === 0 ? (
          <p className="text-sm text-muted">No enrollments yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 font-medium">Student</th>
                <th className="py-2 font-medium">Email</th>
                <th className="py-2 font-medium">Source</th>
                <th className="py-2 font-medium">Enrolled</th>
              </tr>
            </thead>
            <tbody>
              {analytics.recent_enrollments.map((row, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  <td className="py-2">{row.user_name}</td>
                  <td className="py-2 text-muted">{row.user_email}</td>
                  <td className="py-2 text-muted">{row.source}</td>
                  <td className="py-2 text-muted">
                    {new Date(row.enrolled_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
