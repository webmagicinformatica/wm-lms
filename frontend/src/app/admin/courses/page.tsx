import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Course, Enrollment, OrderSummary } from "@/lib/types";
import { AdminCoursesTable, CourseRow } from "@/components/admin/admin-courses-table";

export default async function AdminCoursesPage() {
  await requireRole("ADMIN");

  const [courses, enrollments, orderSummary] = await Promise.all([
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Enrollment[]>("/api/admin/enrollments"),
    apiFetch<OrderSummary>("/api/admin/orders/summary"),
  ]);

  const enrolledCountByCourse = new Map<string, number>();
  for (const enrollment of enrollments) {
    if (enrollment.status !== "ACTIVE") continue;
    enrolledCountByCourse.set(enrollment.course_id, (enrolledCountByCourse.get(enrollment.course_id) ?? 0) + 1);
  }
  const revenueByCourse = new Map(orderSummary.by_course.map((row) => [row.course_id, row.total_revenue]));

  const rows: CourseRow[] = courses.map((course) => ({
    ...course,
    enrolledCount: enrolledCountByCourse.get(course.id) ?? 0,
    revenue: revenueByCourse.get(course.id) ?? null,
  }));

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">All Courses</h1>
          <p className="text-sm text-muted">{courses.length} total</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/instructor/content"
            className="rounded-md border border-border px-3 py-2 text-sm hover:bg-surface"
          >
            Content Library
          </Link>
          <Link
            href="/instructor/courses/new"
            className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
          >
            New Course
          </Link>
        </div>
      </div>

      {courses.length === 0 ? <p className="text-sm text-muted">No courses yet.</p> : <AdminCoursesTable courses={rows} />}
    </main>
  );
}
