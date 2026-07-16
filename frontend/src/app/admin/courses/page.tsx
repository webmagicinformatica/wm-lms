import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Course, EnrollmentCountByCourse, OrderSummary } from "@/lib/types";
import { AdminCoursesTable, CourseRow } from "@/components/admin/admin-courses-table";
import { AdminPageTabs, COURSES_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { page: pageParam, page_size: pageSizeParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const [courses, enrollmentCounts, orderSummary] = await Promise.all([
    apiFetch<Course[]>("/api/courses"),
    apiFetch<EnrollmentCountByCourse[]>("/api/admin/enrollments/counts-by-course"),
    apiFetch<OrderSummary>("/api/admin/orders/summary"),
  ]);

  const enrolledCountByCourse = new Map(enrollmentCounts.map((row) => [row.course_id, row.count]));
  const revenueByCourse = new Map(orderSummary.by_course.map((row) => [row.course_id, row.total_revenue]));

  const rows: CourseRow[] = courses.map((course) => ({
    ...course,
    enrolledCount: enrolledCountByCourse.get(course.id) ?? 0,
    revenue: revenueByCourse.get(course.id) ?? null,
  }));
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={COURSES_TABS} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">All Courses</h1>
          <p className="text-sm text-muted">{courses.length} total</p>
        </div>
        <Link
          href="/instructor/courses/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Course
        </Link>
      </div>

      {courses.length === 0 ? (
        <p className="text-sm text-muted">No courses yet.</p>
      ) : (
        <>
          <div className="flex justify-end">
            <PageSizeSelect pageSize={pageSize} basePath="/admin/courses" searchParams={{}} />
          </div>
          <AdminCoursesTable courses={pageRows} />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={rows.length}
            basePath="/admin/courses"
            searchParams={{ page_size: String(pageSize) }}
          />
        </>
      )}
    </main>
  );
}
