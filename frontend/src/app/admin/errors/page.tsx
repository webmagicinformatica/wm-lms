import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AppErrorLog } from "@/lib/types";
import { AdminPageTabs, SYSTEM_TABS } from "@/components/admin/admin-page-tabs";
import { AdminErrorLogTable } from "@/components/admin/admin-error-log-table";
import { AdminPage } from "@/components/admin/admin-page";

export default async function AdminErrorsPage() {
  await requireRole("ADMIN");

  const errors = await apiFetch<AppErrorLog[]>("/api/admin/errors");

  return (
    <AdminPage
      title="Error Log"
      description="Unhandled exceptions from API requests, scheduled background jobs, and integration failures (Google Calendar, Google Contacts, outbound mail), most recent first."
      tabs={<AdminPageTabs tabs={SYSTEM_TABS} />}
    >

      <AdminErrorLogTable errors={errors} />
    </AdminPage>
  );
}
