import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AppErrorLog, Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { AdminPageTabs, SYSTEM_TABS } from "@/components/admin/admin-page-tabs";
import { AdminErrorLogTable } from "@/components/admin/admin-error-log-table";

export default async function AdminErrorsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { page, pageSize } = parsePageParams(await searchParams);
  const { items: errors, total } = await apiFetch<Paginated<AppErrorLog>>(
    `/api/admin/errors?page=${page}&page_size=${pageSize}`,
  );

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={SYSTEM_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Error Log</h1>
        <p className="text-sm text-muted">
          Unhandled exceptions from API requests, scheduled background jobs, and integration failures
          (Google Calendar, Google Contacts, outbound mail), most recent first.
        </p>
        <p className="mt-1 text-sm text-muted">{total} logged in total</p>
      </div>

      <AdminErrorLogTable key={`${page}-${pageSize}`} errors={errors} />
      <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/errors" />
    </main>
  );
}
