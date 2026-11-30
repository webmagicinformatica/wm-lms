import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AdminAnalyticsSummary, AnalyticsRangeKey } from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";
import { AnalyticsRangePicker } from "@/components/admin/analytics-range-picker";
import { AnalyticsLineChart } from "@/components/admin/analytics-line-chart";
import { TopCoursesByEnrollmentChart } from "@/components/admin/top-courses-by-enrollment-chart";
import { BreakdownBarChart } from "@/components/admin/breakdown-bar-chart";
import { SourceDonutChart } from "@/components/admin/source-donut-chart";
import { PremiumFunnel, type PremiumFunnelData } from "@/components/admin/premium-funnel";

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: AnalyticsRangeKey; start_date?: string; end_date?: string; funnel?: string }>;
}) {
  await requireRole("ADMIN");
  const { range = "30d", start_date, end_date, funnel } = await searchParams;

  const query = new URLSearchParams({ range });
  if (range === "custom" && start_date && end_date) {
    query.set("start_date", start_date);
    query.set("end_date", end_date);
  }
  // The funnel has its own 7/30/90-day pills; default follows the page range.
  const funnelDays = ["7", "30", "90"].includes(funnel ?? "")
    ? Number(funnel)
    : ({ "7d": 7, "30d": 30, "90d": 90 } as Record<string, number>)[range] ?? 30;

  const [summary, funnelData] = await Promise.all([
    apiFetch<AdminAnalyticsSummary>(`/api/admin/analytics?${query.toString()}`),
    apiFetch<PremiumFunnelData>(`/api/admin/analytics/premium-funnel?days=${funnelDays}`).catch(() => null),
  ]);

  return (
    <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Analytics</h1>
        <AnalyticsRangePicker range={range} startDate={summary.range_start} endDate={summary.range_end} />
      </div>
      <p className="-mt-4 text-xs text-muted">
        Trends and engagement below reflect {summary.range_start} to {summary.range_end}. Platform
        totals and long-run charts are all-time.
      </p>

      {funnelData && <PremiumFunnel data={funnelData} linkParams={Object.fromEntries(query.entries())} />}

      <div className="flex flex-wrap gap-4">
        <StatTile label="Total users" value={String(summary.total_users)} />
        <StatTile label="Students" value={String(summary.total_students)} />
        <StatTile label="Instructors" value={String(summary.total_instructors)} />
        <StatTile label="Active enrollments" value={String(summary.active_enrollments)} />
        <StatTile label="Completion rate" value={`${summary.overall_completion_rate_percent}%`} />
      </div>

      <div className="flex flex-wrap gap-4">
        <StatTile
          label="New enrollments (period)"
          value={String(summary.new_enrollments.current)}
          changePercent={summary.new_enrollments.change_percent}
        />
        <StatTile
          label="New students (period)"
          value={String(summary.new_students.current)}
          changePercent={summary.new_students.change_percent}
        />
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Engagement</h2>
        <div className="flex flex-wrap gap-4">
          <StatTile label="Active learners (7d)" value={String(summary.engagement.active_learners_7d)} />
          <StatTile label="Active learners (30d)" value={String(summary.engagement.active_learners_30d)} />
          <StatTile
            label="Avg. lessons / active learner (30d)"
            value={String(summary.engagement.avg_lessons_completed_per_active_learner_30d)}
          />
          <StatTile
            label="At-risk students"
            value={String(summary.engagement.at_risk_students)}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-md border border-border p-4">
          <h2 className="mb-4 text-lg font-semibold">Enrollments by month</h2>
          <AnalyticsLineChart
            data={summary.enrollments_by_month.map((d) => ({ label: d.month, value: d.count }))}
          />
        </section>

        <section className="rounded-md border border-border p-4">
          <h2 className="mb-4 text-lg font-semibold">New students by month</h2>
          <AnalyticsLineChart
            data={summary.new_students_by_month.map((d) => ({ label: d.month, value: d.count }))}
          />
        </section>

        <section className="rounded-md border border-border p-4 xl:col-span-2">
          <h2 className="mb-4 text-lg font-semibold">Top courses by enrollment</h2>
          <TopCoursesByEnrollmentChart data={summary.top_courses_by_enrollment} />
        </section>

        <section className="rounded-md border border-border p-4">
          <h2 className="mb-4 text-lg font-semibold">Enrollments by instructor</h2>
          <BreakdownBarChart data={summary.by_instructor} emptyLabel="No instructor data yet." />
        </section>

        <section className="rounded-md border border-border p-4">
          <h2 className="mb-4 text-lg font-semibold">Enrollments by category</h2>
          <BreakdownBarChart data={summary.by_category} emptyLabel="No courses have a category assigned yet." />
        </section>

        <section className="rounded-md border border-border p-4 xl:col-span-2">
          <h2 className="mb-4 text-lg font-semibold">Enrollments by source</h2>
          <SourceDonutChart data={summary.by_source} />
        </section>
      </div>
    </main>
  );
}
