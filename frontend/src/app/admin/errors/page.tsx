import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AppErrorLog } from "@/lib/types";
import { AdminPageTabs, SYSTEM_TABS } from "@/components/admin/admin-page-tabs";
import { AdminErrorLogTable } from "@/components/admin/admin-error-log-table";

export default async function AdminErrorsPage() {
  await requireRole("ADMIN");

  const errors = await apiFetch<AppErrorLog[]>("/api/admin/errors");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={SYSTEM_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Error Log</h1>
        <p className="text-sm text-muted">
          Unhandled exceptions from API requests, scheduled background jobs, and integration failures
          (Google Calendar, Google Contacts, outbound mail), most recent first.
        </p>
      </div>

      <AdminErrorLogTable errors={errors} />
    </main>
  );
}
