import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { OrderSummary, Classroom } from "@/lib/types";
import { AdminClassroomsTable, ClassroomRow } from "@/components/admin/admin-classrooms-table";

export default async function AdminClassroomsPage() {
  await requireRole("ADMIN");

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

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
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

      {classrooms.length === 0 ? <p className="text-sm text-muted">No classrooms yet.</p> : <AdminClassroomsTable classrooms={rows} />}
    </main>
  );
}
