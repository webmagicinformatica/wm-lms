import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { OrderSummary, Classroom } from "@/lib/types";
import { AdminClassroomsTable, ClassroomRow } from "@/components/admin/admin-classrooms-table";
import { AdminPageTabs, CLASSROOMS_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;

export default async function AdminClassroomsPage({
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

  const [classrooms, orderSummary] = await Promise.all([
    apiFetch<Classroom[]>("/api/admin/classrooms"),
    apiFetch<OrderSummary>("/api/admin/orders/summary"),
  ]);

  const revenueByClassroom = new Map(orderSummary.by_classroom.map((row) => [row.classroom_id, row]));

  const rows: ClassroomRow[] = classrooms.map((classroom) => {
    const stats = revenueByClassroom.get(classroom.id);
    return {
      ...classroom,
      orderCount: stats?.order_count ?? 0,
      revenue: stats?.total_revenue ?? null,
    };
  });
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={CLASSROOMS_TABS} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Classrooms</h1>
          <p className="text-sm text-muted">{classrooms.length} total</p>
        </div>
        <Link
          href="/admin/classrooms/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Classroom
        </Link>
      </div>

      {classrooms.length === 0 ? (
        <p className="text-sm text-muted">No classrooms yet.</p>
      ) : (
        <>
          <div className="flex justify-end">
            <PageSizeSelect pageSize={pageSize} basePath="/admin/classrooms" searchParams={{}} />
          </div>
          <AdminClassroomsTable classrooms={pageRows} />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={rows.length}
            basePath="/admin/classrooms"
            searchParams={{ page_size: String(pageSize) }}
          />
        </>
      )}
    </main>
  );
}
