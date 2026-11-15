import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AppErrorLog, Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { AdminPageTabs, SYSTEM_TABS } from "@/components/admin/admin-page-tabs";
import { AdminErrorLogTable } from "@/components/admin/admin-error-log-table";
import { AdminPage } from "@/components/admin/admin-page";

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
    <AdminPage
      title="Error Log"
      description={
        <>
          <p>
            Unhandled exceptions from API requests, scheduled background jobs, and integration failures
            (Google Calendar, Google Contacts, outbound mail), most recent first.
          </p>
          <p className="mt-1">{total} logged in total</p>
        </>
      }
      tabs={<AdminPageTabs tabs={SYSTEM_TABS} />}
    >
      <AdminErrorLogTable key={`${page}-${pageSize}`} errors={errors} />
      <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/errors" />
    </AdminPage>
  );
}
