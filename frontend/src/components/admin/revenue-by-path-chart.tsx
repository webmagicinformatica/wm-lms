import { RevenueByCourseChart } from "@/components/admin/revenue-by-course-chart";
import { OrderByLearningPath } from "@/lib/types";

/** Career paths bought as a whole (CP-03), drawn like revenue by course. */
export function RevenueByPathChart({ data }: { data: OrderByLearningPath[] }) {
  if (data.length === 0) return <p className="text-sm text-muted">No career path sold yet.</p>;
  return (
    <RevenueByCourseChart
      data={data.map((d) => ({
        course_id: d.learning_path_id,
        course_title: d.learning_path_title,
        total_revenue: d.total_revenue,
        order_count: d.order_count,
      }))}
    />
  );
}
