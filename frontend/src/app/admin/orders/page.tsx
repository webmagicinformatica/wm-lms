import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Order, OrderSummary } from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";
import { RevenueByMonthChart } from "@/components/admin/revenue-by-month-chart";
import { RevenueByCourseChart } from "@/components/admin/revenue-by-course-chart";
import { RevenueByClassroomChart } from "@/components/admin/revenue-by-classroom-chart";
import { AdminOrdersTable } from "@/components/admin/admin-orders-table";
import { AdminPageTabs, COMMERCE_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminOrdersPage() {
  await requireRole("ADMIN");

  const [summary, orders] = await Promise.all([
    apiFetch<OrderSummary>("/api/admin/orders/summary"),
    apiFetch<Order[]>("/api/admin/orders"),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={COMMERCE_TABS} />
      <h1 className="text-xl font-semibold">Orders & Revenue</h1>

      <div className="flex flex-wrap gap-4">
        <StatTile label="Total revenue" value={`₹${summary.total_revenue}`} />
        <StatTile label="Total paid orders" value={String(summary.total_orders)} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-md border border-border p-4">
          <h2 className="mb-4 text-lg font-semibold">Revenue by month</h2>
          <RevenueByMonthChart data={summary.by_month} />
        </section>

        <section className="rounded-md border border-border p-4">
          <h2 className="mb-4 text-lg font-semibold">Revenue by course</h2>
          <RevenueByCourseChart data={summary.by_course} />
        </section>

        <section className="rounded-md border border-border p-4">
          <h2 className="mb-4 text-lg font-semibold">Revenue by classroom</h2>
          <RevenueByClassroomChart data={summary.by_classroom} />
        </section>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">All Orders</h2>
        <AdminOrdersTable orders={orders} />
      </section>
    </main>
  );
}
