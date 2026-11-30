import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { PushOptIn } from "@/components/push-opt-in";
import { AdminPageTabs, MAIL_TABS } from "@/components/admin/admin-page-tabs";
import {
  removeSubscriberAction,
  runRemindersNowAction,
  sendDailyReportNowAction,
  saveNotificationSettingsAction,
  sendBroadcastAction,
  sendTestNotificationAction,
} from "./actions";

type Overview = {
  settings: {
    new_course_enabled: boolean;
    new_course_title: string;
    new_course_body: string;
    inactivity_enabled: boolean;
    inactivity_days: number;
    inactivity_max_reminders: number;
    inactivity_email_fallback: boolean;
    inactivity_title: string;
    inactivity_body: string;
    inactivity_last_run_at: string | null;
    daily_report_enabled?: boolean;
    daily_report_last_sent_on?: string | null;
  };
  stats: { devices: number; devices_signed_in: number; devices_visitors: number; students_inactive_now: number };
};

type ReminderReport = {
  days: number;
  reminded: number;
  by_push: number;
  by_email: number;
  clicked: number;
  came_back: number;
  away_now: number;
  due_next_run: number;
  maxed_out: number;
  items: {
    id: string;
    name: string;
    email: string;
    course_title: string | null;
    channel: string;
    sent_at: string;
    clicked_at: string | null;
    returned_at: string | null;
  }[];
};

function pct(part: number, whole: number) {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–";
}

type LogEntry = {
  id: string;
  kind: "NEW_COURSE" | "INACTIVITY" | "BROADCAST" | "TEST";
  title: string;
  body: string;
  url: string | null;
  push_sent: number;
  push_failed: number;
  emails_queued: number;
  created_at: string;
};

type Subscriber = {
  id: string;
  name: string | null;
  email: string | null;
  role: string | null;
  device: string;
  push_service: string;
  created_at: string;
  last_success_at: string | null;
  failure_count: number;
};

const KIND_LABEL: Record<LogEntry["kind"], string> = {
  NEW_COURSE: "New course",
  INACTIVITY: "Come-back reminders",
  BROADCAST: "Announcement",
  TEST: "Test",
};

const input =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent/60 focus:outline-none";
const label = "flex flex-col gap-1.5 text-sm font-medium text-foreground";
const card = "flex flex-col gap-4 rounded-lg border border-border bg-surface p-5";

function Toggle({ name, defaultChecked, title, hint }: { name: string; defaultChecked: boolean; title: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-4">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span
        aria-hidden
        className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-border transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
      />
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-foreground">{title}</span>
        <span className="text-xs text-muted">{hint}</span>
      </span>
    </label>
  );
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
}

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { error, success } = params;
  const { page, pageSize } = parsePageParams(params);
  const [{ settings, stats }, { items: log, total: logTotal }, subscribers, reminders] = await Promise.all([
    apiFetch<Overview>("/api/admin/notifications"),
    apiFetch<Paginated<LogEntry>>(`/api/admin/notifications/log?page=${page}&page_size=${pageSize}`),
    apiFetch<Subscriber[]>("/api/admin/notifications/subscribers"),
    apiFetch<ReminderReport>("/api/admin/notifications/reminders?days=30"),
  ]);

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-8">
      <AdminPageTabs tabs={MAIL_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Push notifications</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Browser push notifications for new courses and come-back reminders, plus one-off announcements.
          Visitors and students opt in with the bell card on the homepage and My Learning.
        </p>
      </div>

      {error && <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>}
      {success && <div className="rounded border border-success/40 bg-success/10 p-3 text-sm text-success">{success}</div>}

      <section className="grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Subscribed devices", value: stats.devices },
          { label: "Students", value: stats.devices_signed_in },
          { label: "Visitors", value: stats.devices_visitors },
          { label: `Enrolled students away ${settings.inactivity_days}+ days`, value: stats.students_inactive_now },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-surface p-4">
            <p className="text-2xl font-bold text-foreground">{s.value.toLocaleString("en-IN")}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </section>

      <section className="flex max-w-4xl flex-col gap-3" id="reminders">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Come-back reminders: are they working? (last {reminders.days} days)
          </h2>
          <p className="mt-1 text-sm text-muted">
            Students enrolled in a course who haven&apos;t opened a lesson for {settings.inactivity_days} days (or never
            started) get a reminder: a push notification, or an email if they have no notifications on. Up to{" "}
            {settings.inactivity_max_reminders} reminders, a week apart. A reminder <strong>worked</strong> when the
            student opens a lesson afterwards.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-surface p-4">
            <p className="text-2xl font-bold text-foreground">{reminders.reminded.toLocaleString("en-IN")}</p>
            <p className="text-xs text-muted">
              Reminders sent · {reminders.by_push} push, {reminders.by_email} email
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface p-4">
            <p className="text-2xl font-bold text-foreground">
              {reminders.clicked.toLocaleString("en-IN")}{" "}
              <span className="text-sm font-medium text-muted">{pct(reminders.clicked, reminders.reminded)}</span>
            </p>
            <p className="text-xs text-muted">Opened the reminder link</p>
          </div>
          <div className="rounded-lg border border-success/40 bg-success/10 p-4">
            <p className="text-2xl font-bold text-foreground">
              {reminders.came_back.toLocaleString("en-IN")}{" "}
              <span className="text-sm font-medium text-muted">{pct(reminders.came_back, reminders.reminded)}</span>
            </p>
            <p className="text-xs text-muted">Came back and opened a lesson</p>
          </div>
        </div>
        <p className="text-sm text-muted">
          Right now: <strong className="text-foreground">{reminders.away_now.toLocaleString("en-IN")}</strong> enrolled
          students are away {settings.inactivity_days}+ days ·{" "}
          <strong className="text-foreground">{reminders.due_next_run.toLocaleString("en-IN")}</strong> will get a
          reminder in the next daily run ·{" "}
          <strong className="text-foreground">{reminders.maxed_out.toLocaleString("en-IN")}</strong> already had all{" "}
          {settings.inactivity_max_reminders} reminders.
        </p>
        {reminders.items.length === 0 ? (
          <p className="text-sm text-muted">No reminders sent in the last {reminders.days} days.</p>
        ) : (
          <div className="max-h-[28rem] overflow-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-surface text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-2 font-medium">Student</th>
                  <th className="px-4 py-2 font-medium">Course</th>
                  <th className="px-4 py-2 font-medium">Sent</th>
                  <th className="px-4 py-2 font-medium">Opened link</th>
                  <th className="px-4 py-2 font-medium">Came back</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {reminders.items.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-4 py-2">
                      <p className="font-medium text-foreground">{r.name}</p>
                      <p className="text-xs text-muted">{r.email}</p>
                    </td>
                    <td className="px-4 py-2 text-foreground">{r.course_title ?? "–"}</td>
                    <td className="whitespace-nowrap px-4 py-2">
                      <p className="text-foreground">{formatWhen(r.sent_at)}</p>
                      <p className="text-xs text-muted">{r.channel === "push" ? "Push notification" : "Email"}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2">
                      {r.clicked_at ? <span className="text-foreground">{formatWhen(r.clicked_at)}</span> : <span className="text-muted">Not yet</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2">
                      {r.returned_at ? (
                        <span className="font-medium text-success">✓ {formatWhen(r.returned_at)}</span>
                      ) : (
                        <span className="text-muted">Not yet</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex max-w-4xl flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Subscribed devices ({subscribers.length.toLocaleString("en-IN")})
        </h2>
        {subscribers.length === 0 ? (
          <p className="text-sm text-muted">No one has turned on notifications yet.</p>
        ) : (
          <div className="max-h-[28rem] overflow-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-surface text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-2 font-medium">Who</th>
                  <th className="px-4 py-2 font-medium">Device</th>
                  <th className="px-4 py-2 font-medium">Subscribed</th>
                  <th className="px-4 py-2 font-medium">Last delivered</th>
                  <th className="px-4 py-2 font-medium">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {subscribers.map((sub) => (
                  <tr key={sub.id} className="align-top">
                    <td className="px-4 py-2">
                      {sub.email ? (
                        <>
                          <p className="font-medium text-foreground">{sub.name}</p>
                          <p className="text-xs text-muted">
                            {sub.email}
                            {sub.role && sub.role !== "STUDENT" ? ` · ${sub.role.toLowerCase()}` : ""}
                          </p>
                        </>
                      ) : (
                        <span className="text-muted">Visitor (not logged in)</span>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <p className="text-foreground">{sub.device}</p>
                      <p className="text-xs text-muted">{sub.push_service}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 text-muted">{formatWhen(sub.created_at)}</td>
                    <td className="whitespace-nowrap px-4 py-2">
                      {sub.last_success_at ? (
                        <span className="text-muted">{formatWhen(sub.last_success_at)}</span>
                      ) : (
                        <span className="text-muted">Nothing sent yet</span>
                      )}
                      {sub.failure_count > 0 && (
                        <p className="text-xs text-danger">{sub.failure_count} failed attempt(s)</p>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <form action={removeSubscriberAction}>
                        <input type="hidden" name="id" value={sub.id} />
                        <ConfirmSubmitButton
                          className="text-xs font-medium text-muted underline hover:text-danger"
                          title="Remove this subscriber?"
                          message="This device will stop receiving push notifications until it opts in again."
                          confirmLabel="Remove"
                          pendingLabel="Removing..."
                        >
                          Remove
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-muted">
          “Last delivered” means the push service (Google, Apple or Mozilla) accepted the notification. If someone still
          doesn’t see it, notifications for their browser are usually switched off in their phone or computer settings.
        </p>
      </section>

      <section className="flex max-w-4xl flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">This browser</h2>
        <PushOptIn audience="student" variant="inline" />
        <form action={sendTestNotificationAction}>
          <SubmitButton className="rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-surface">
            Send a test to my devices
          </SubmitButton>
        </form>
      </section>

      <form action={saveNotificationSettingsAction} className="flex max-w-4xl flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Automatic notifications</h2>

        <div className={card}>
          <Toggle
            name="new_course_enabled"
            defaultChecked={settings.new_course_enabled}
            title="New course published"
            hint="Sent once to every subscribed device the first time a course is published. Its “Notify me” list also gets an email."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <label className={label}>
              Title
              <input name="new_course_title" defaultValue={settings.new_course_title} maxLength={120} required className={input} />
            </label>
            <label className={label}>
              Message
              <input name="new_course_body" defaultValue={settings.new_course_body} maxLength={300} required className={input} />
            </label>
          </div>
          <p className="text-xs text-muted">
            <code>{"{{course_title}}"}</code> is replaced with the course name. Tapping the notification opens the course page.
          </p>
        </div>

        <div className={card}>
          <Toggle
            name="inactivity_enabled"
            defaultChecked={settings.inactivity_enabled}
            title="Come-back reminder"
            hint="From about 9:30 IST, students who haven’t opened a lesson for the set number of days get a reminder, at most once a week, stopping after the maximum until they come back. Emails go out in hourly batches (40 an hour by default) so password resets and receipts always get through."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <label className={label}>
              Remind after this many days away
              <input type="number" name="inactivity_days" min={1} max={90} defaultValue={settings.inactivity_days} required className={input} />
            </label>
            <label className={label}>
              Maximum reminders until they return
              <input type="number" name="inactivity_max_reminders" min={1} max={12} defaultValue={settings.inactivity_max_reminders} required className={input} />
            </label>
            <label className={label}>
              Title
              <input name="inactivity_title" defaultValue={settings.inactivity_title} maxLength={120} required className={input} />
            </label>
            <label className={label}>
              Message
              <input name="inactivity_body" defaultValue={settings.inactivity_body} maxLength={300} required className={input} />
            </label>
          </div>
          <Toggle
            name="inactivity_email_fallback"
            defaultChecked={settings.inactivity_email_fallback}
            title="Email students who don’t have notifications on"
            hint="Uses the “Come-back reminder” email (Mail › Triggers)."
          />
          <p className="text-xs text-muted">
            <code>{"{{course_title}}"}</code> is the course they were last studying; tapping opens it.{" "}
            {settings.inactivity_last_run_at
              ? `Last run: ${formatWhen(settings.inactivity_last_run_at)}.`
              : "Not run yet."}{" "}
            <Link href="/admin/mail/triggers/inactivity_reminder" className="text-accent underline">
              Edit the emails
            </Link>
          </p>
        </div>

        <div className={card}>
          <Toggle
            name="daily_report_enabled"
            defaultChecked={settings.daily_report_enabled ?? true}
            title="Daily report email"
            hint="Every morning (from 9:00 IST) yesterday’s visitors, sign-ups, enrollments, learning activity and site health, compared with the day before. Goes to the Notify email set under Mail › SMTP."
          />
          <p className="text-xs text-muted">
            {settings.daily_report_last_sent_on
              ? `Last sent for the morning of ${settings.daily_report_last_sent_on}.`
              : "Not sent yet."}
          </p>
        </div>

        <SubmitButton className="self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover">
          Save settings
        </SubmitButton>
      </form>

      <form action={sendDailyReportNowAction} className="max-w-4xl">
        <SubmitButton className="rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-surface">
          Email me today’s report so far
        </SubmitButton>
        <span className="ml-3 text-xs text-muted">The scheduled report covers the whole of yesterday.</span>
      </form>

      <form action={runRemindersNowAction} className="max-w-4xl">
        <SubmitButton className="rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-surface">
          Run come-back reminders now
        </SubmitButton>
        <span className="ml-3 text-xs text-muted">Same rules as the daily run, so nobody is reminded twice in a week.</span>
      </form>

      <form action={sendBroadcastAction} className={`${card} max-w-4xl`}>
        <div>
          <h2 className="text-base font-semibold text-foreground">Send an announcement</h2>
          <p className="text-xs text-muted">
            Goes to all {stats.devices.toLocaleString("en-IN")} subscribed device{stats.devices === 1 ? "" : "s"} right away.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className={label}>
            Title
            <input name="title" maxLength={120} required placeholder="New AI path launched" className={input} />
          </label>
          <label className={label}>
            Link (page on the site)
            <input name="url" maxLength={1024} required defaultValue="/courses" placeholder="/learning-paths/ai" className={input} />
          </label>
        </div>
        <label className={label}>
          Message
          <textarea name="body" maxLength={300} required rows={2} placeholder="Build AI agents with MCP, free." className={input} />
        </label>
        <SubmitButton className="self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover">
          Send announcement
        </SubmitButton>
      </form>

      <section className="flex max-w-4xl flex-col gap-3">
        <h2 id="notification-log" className="text-sm font-semibold uppercase tracking-wide text-muted">
          Recent notifications ({logTotal.toLocaleString("en-IN")})
        </h2>
        {log.length === 0 ? (
          <p className="text-sm text-muted">Nothing sent yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-2 font-medium">When</th>
                  <th className="px-4 py-2 font-medium">Type</th>
                  <th className="px-4 py-2 font-medium">Notification</th>
                  <th className="px-4 py-2 text-right font-medium">Pushes</th>
                  <th className="px-4 py-2 text-right font-medium">Emails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {log.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-2 text-muted">{formatWhen(entry.created_at)}</td>
                    <td className="whitespace-nowrap px-4 py-2">{KIND_LABEL[entry.kind]}</td>
                    <td className="px-4 py-2">
                      <p className="font-medium text-foreground">{entry.title}</p>
                      <p className="text-xs text-muted">{entry.body}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 text-right">
                      {entry.push_sent}
                      {entry.push_failed > 0 && <span className="text-xs text-danger"> ({entry.push_failed} failed)</span>}
                    </td>
                    <td className="px-4 py-2 text-right">{entry.emails_queued}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminListFooter page={page} pageSize={pageSize} total={logTotal} basePath="/admin/notifications" />
      </section>
    </main>
  );
}
