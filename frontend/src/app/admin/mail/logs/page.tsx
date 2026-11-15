import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { EmailLog, Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { AdminPageTabs, MAIL_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminEmailLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { page, pageSize } = parsePageParams(await searchParams);
  const { items: logs, total } = await apiFetch<Paginated<EmailLog>>(
    `/api/admin/mail/logs?page=${page}&page_size=${pageSize}`,
  );

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={MAIL_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Send Logs</h1>
        <p className="text-sm text-muted">Every email send attempt across all triggers, most recent first ({total} in total).</p>
      </div>

      {logs.length === 0 ? (
        <p className="text-sm text-muted">No emails have been sent yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="p-3">Sent</th>
                <th className="p-3">Trigger</th>
                <th className="p-3">Recipient</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-border last:border-b-0">
                  <td className="whitespace-nowrap p-3 text-muted">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="p-3 font-mono text-xs">{log.trigger_key}</td>
                  <td className="p-3">{log.recipient}</td>
                  <td className="p-3">{log.subject}</td>
                  <td className="p-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        log.status === "SENT"
                          ? "bg-green-500/10 text-green-700 dark:text-green-400"
                          : "bg-red-500/10 text-red-700 dark:text-red-400"
                      }`}
                      title={log.error_message ?? undefined}
                    >
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/mail/logs" />
    </main>
  );
}
