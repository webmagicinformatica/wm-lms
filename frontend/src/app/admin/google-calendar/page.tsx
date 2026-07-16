import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { GoogleCalendarStatus, GoogleCalendarSyncLogPage } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import { AdminPageTabs, INTEGRATIONS_TABS } from "@/components/admin/admin-page-tabs";
import { connectGoogleCalendarAction, disconnectGoogleCalendarAction, toggleActiveAction } from "./actions";

const SOURCES = [
  { value: "instructor_slot", label: "Connect with Instructor" },
  { value: "advisor_enquiry", label: "Talk to Advisor" },
];
const STATUSES = ["SENT", "FAILED"] as const;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;
const BASE_PATH = "/admin/google-calendar";

export default async function AdminGoogleCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
    q?: string;
    source?: string;
    status?: string;
    page?: string;
    page_size?: string;
  }>;
}) {
  await requireRole("ADMIN");
  const { error, success, q, source, status: statusFilter, page: pageParam, page_size: pageSizeParam } =
    await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const logsQuery = new URLSearchParams();
  if (q) logsQuery.set("q", q);
  if (source) logsQuery.set("source", source);
  if (statusFilter) logsQuery.set("status", statusFilter);
  logsQuery.set("page", String(page));
  logsQuery.set("page_size", String(pageSize));

  const [status, logPage] = await Promise.all([
    apiFetch<GoogleCalendarStatus>("/api/admin/google-calendar"),
    apiFetch<GoogleCalendarSyncLogPage>(`/api/admin/google-calendar/logs?${logsQuery.toString()}`),
  ]);

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={INTEGRATIONS_TABS} />

      <div>
        <h1 className="text-xl font-semibold">Google Calendar</h1>
        <p className="text-sm text-muted">
          When connected, every Connect with Instructor booking and Talk to Advisor booking
          automatically creates a Google Meet-enabled calendar event on this account and invites
          both parties. Both bookings still succeed even if this isn&apos;t connected — they just
          won&apos;t have a Meet link.
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}
      {success && (
        <div className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          {success}
        </div>
      )}

      <section className="flex max-w-3xl flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        {!status.connected ? (
          <>
            <p className="text-sm text-muted">
              No Google account connected yet. Connecting requires an admin to authorize access to a
              Google account&apos;s Calendar.
            </p>
            <form action={connectGoogleCalendarAction}>
              <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                Connect Google Account
              </SubmitButton>
            </form>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1 text-sm">
              <span className="text-muted">Connected account</span>
              <span className="font-medium">{status.connected_email}</span>
            </div>

            <form action={toggleActiveAction} className="flex flex-col gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="is_active" defaultChecked={status.is_active} />
                Active — create Meet events for new bookings
              </label>

              <label className="flex flex-col gap-1 text-sm">
                Extra attendee for Talk to Advisor invites (optional)
                <input
                  type="email"
                  name="cc_email"
                  defaultValue={status.cc_email ?? ""}
                  placeholder="e.g. admissions@webmagicinformatica.com"
                  className="rounded-md border border-border bg-background px-3 py-2"
                />
                <span className="text-xs text-muted">
                  Added to every Talk to Advisor calendar invite, alongside the visitor and the
                  notify-email address. Office Hours has its own per-instructor equivalent, set by
                  each instructor at Instructor → Office Hours (or by an admin on their behalf at
                  Admin → Office Hours).
                </span>
              </label>

              <label className="flex flex-col gap-1 text-sm">
                Office Hours invite title
                <input
                  type="text"
                  name="instructor_event_title"
                  defaultValue={status.instructor_event_title}
                  className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Talk to Advisor invite title
                <input
                  type="text"
                  name="advisor_event_title"
                  defaultValue={status.advisor_event_title}
                  className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs"
                />
              </label>
              <p className="text-xs text-muted">
                Placeholders: Office Hours supports{" "}
                <code className="rounded bg-background px-1">{"{{instructor_name}}"}</code>,{" "}
                <code className="rounded bg-background px-1">{"{{student_name}}"}</code>,{" "}
                <code className="rounded bg-background px-1">{"{{topic}}"}</code>. Talk to Advisor
                supports <code className="rounded bg-background px-1">{"{{name}}"}</code>,{" "}
                <code className="rounded bg-background px-1">{"{{advisor_name}}"}</code>.
              </p>

              <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                Save
              </SubmitButton>
            </form>

            <form action={disconnectGoogleCalendarAction} className="border-t border-border pt-4">
              <SubmitButton className="self-start rounded-md border border-red-300 px-3 py-2 text-sm text-red-700 hover:bg-red-50">
                Disconnect
              </SubmitButton>
            </form>

            {status.updated_at && (
              <div className="border-t border-border pt-4 text-xs text-muted">
                Last updated {new Date(status.updated_at).toLocaleString()}
              </div>
            )}
          </>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Sync Logs</h2>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <form className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm">
              Search
              <input
                name="q"
                defaultValue={q ?? ""}
                placeholder="Summary or attendee email"
                className="w-64 rounded-md border border-border bg-surface px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Source
              <select
                name="source"
                defaultValue={source ?? ""}
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
              >
                <option value="">All</option>
                {SOURCES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Status
              <select
                name="status"
                defaultValue={statusFilter ?? ""}
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
              >
                <option value="">All</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
            >
              Filter
            </button>
          </form>
          <PageSizeSelect pageSize={pageSize} basePath={BASE_PATH} searchParams={{ q, source, status: statusFilter }} />
        </div>

        {logPage.items.length === 0 ? (
          <p className="text-sm text-muted">No events match these filters.</p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-sm">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="p-3">Created</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Summary</th>
                    <th className="p-3">Attendees</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logPage.items.map((log) => (
                    <tr key={log.id} className="border-b border-border last:border-b-0">
                      <td className="whitespace-nowrap p-3 text-muted">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="p-3 font-mono text-xs">{log.source}</td>
                      <td className="p-3">{log.summary}</td>
                      <td className="p-3 text-muted">{log.attendees}</td>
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

            <Pagination
              page={page}
              pageSize={pageSize}
              total={logPage.total}
              basePath={BASE_PATH}
              searchParams={{ q, source, status: statusFilter, page_size: String(pageSize) }}
            />
          </>
        )}
      </section>
    </main>
  );
}
