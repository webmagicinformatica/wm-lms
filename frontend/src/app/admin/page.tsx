import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch, settledOrNull } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";
import type {
  AdminAttentionItem,
  AdminDashboard,
  AdminDashboardOrder,
  AdminDashboardRange,
} from "@/lib/types";
import { AdminPage } from "@/components/admin/admin-page";
import { RetryButton } from "@/components/admin/retry-button";
import { WeeklyBarsChart } from "@/components/admin/weekly-bars-chart";
import { LogoutButton } from "@/components/logout-button";
import { PlusIcon } from "@/components/ui/icons";

const RANGES: { key: AdminDashboardRange; label: string; long: string }[] = [
  { key: "7d", label: "7 days", long: "last 7 days" },
  { key: "30d", label: "30 days", long: "last 30 days" },
  { key: "90d", label: "90 days", long: "last 90 days" },
];

// Server-rendered only, but pinned to IST so the dates match what the
// admins (and the event schedule) mean by "today".
const TIME_ZONE = "Asia/Kolkata";

function formatDay(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(iso).toLocaleString("en-IN", { timeZone: TIME_ZONE, ...options });
}

function relativeTime(iso: string, now: number): string {
  const minutes = Math.max(1, Math.round((now - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return formatDay(iso, { day: "numeric", month: "short" });
}

function Delta({ changePercent, suffix }: { changePercent: number | null; suffix: string }) {
  if (changePercent === null) return <span className="text-sm text-muted">No data for the {suffix}</span>;
  const up = changePercent >= 0;
  return (
    <span className={`text-sm font-medium ${up ? "text-success" : "text-danger"}`}>
      <span aria-hidden="true">{up ? "▲" : "▼"} </span>
      <span className="sr-only">{up ? "Up" : "Down"} </span>
      {Math.abs(changePercent)}% vs {suffix}
    </span>
  );
}

function KpiCard({
  label,
  value,
  href,
  children,
}: {
  label: string;
  value: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:p-5"
    >
      <span className="text-sm text-muted">{label}</span>
      <strong className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{value}</strong>
      {children}
    </Link>
  );
}

const SEVERITY_STYLES: Record<AdminAttentionItem["severity"], { dot: string; label: string }> = {
  critical: { dot: "bg-danger", label: "Critical" },
  warning: { dot: "bg-warning", label: "Warning" },
  info: { dot: "bg-blue-600 dark:bg-blue-400", label: "Info" },
};

const ORDER_STATUS_STYLES: Record<AdminDashboardOrder["status"], string> = {
  PAID: "bg-success/10 text-success",
  CREATED: "bg-warning/10 text-warning",
  FAILED: "bg-danger/10 text-danger",
  CANCELLED: "bg-background text-muted",
};

const ORDER_STATUS_LABELS: Record<AdminDashboardOrder["status"], string> = {
  PAID: "Paid",
  CREATED: "Pending",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

function Card({ title, action, children, className = "" }: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section aria-label={title} className={`flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const cardLinkClass =
  "rounded text-sm font-semibold text-foreground underline decoration-accent decoration-2 underline-offset-4 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent";

type DayNumbers = {
  visitors: number;
  page_views: number;
  /** Named + likely bots, not in `visitors` (TR-04). Missing on an older backend. */
  bot_visitors?: number;
  signups: number;
  enrollments: number;
  active_learners: number;
  lessons_completed: number;
  certificates: number;
  quiz_attempts: number;
  quiz_passed: number;
  contact_messages: number;
  emails_failed: number;
  errors: number;
  reminders_sent: number;
  reminders_worked: number;
  youtube_clicks: number;
};
type DailyReport = { day: string; current: DayNumbers; previous: DayNumbers };

const DAY_TILES: { key: Exclude<keyof DayNumbers, "bot_visitors">; label: string; href?: string; badWhenUp?: boolean }[] = [
  { key: "visitors", label: "Visitors (people)", href: "/admin/traffic" },
  { key: "page_views", label: "Page views", href: "/admin/traffic" },
  { key: "signups", label: "New sign-ups", href: "/admin/users" },
  { key: "enrollments", label: "Enrollments", href: "/admin/enrollments" },
  { key: "active_learners", label: "Active learners", href: "/admin/analytics" },
  { key: "lessons_completed", label: "Lessons completed" },
  { key: "certificates", label: "Certificates issued", href: "/admin/certificates" },
  { key: "quiz_attempts", label: "Quiz attempts", href: "/admin/quiz-attempts" },
  { key: "reminders_sent", label: "Come-back reminders", href: "/admin/notifications#reminders" },
  { key: "reminders_worked", label: "Came back after one", href: "/admin/notifications#reminders" },
  { key: "youtube_clicks", label: "YouTube subscribe clicks" },
  { key: "contact_messages", label: "Contact messages", badWhenUp: true },
  { key: "emails_failed", label: "Emails failed", href: "/admin/mail/logs", badWhenUp: true },
  { key: "errors", label: "Site errors", href: "/admin/errors", badWhenUp: true },
];

function DayTile({ label, now, before, href, badWhenUp, note }: { label: string; now: number; before: number; href?: string; badWhenUp?: boolean; note?: string }) {
  const diff = now - before;
  const good = badWhenUp ? diff < 0 : diff > 0;
  const body = (
    <>
      <span className="text-xs text-muted">{label}</span>
      <span className={`text-xl font-bold ${badWhenUp && now > 0 ? "text-danger" : "text-foreground"}`}>{now.toLocaleString("en-IN")}</span>
      <span className={`text-xs ${diff === 0 ? "text-muted" : good ? "text-success" : "text-danger"}`}>
        {diff === 0 ? "same as day before" : `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff).toLocaleString("en-IN")} vs day before`}
      </span>
      {note && <span className="text-xs text-muted">{note}</span>}
    </>
  );
  const cls = "flex flex-col gap-0.5 rounded-lg border border-border bg-background p-3";
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:border-accent`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; day?: string }>;
}) {
  await requireRole("ADMIN");
  const { range: rawRange, day: rawDay } = await searchParams;
  const reportDay = rawDay === "yesterday" ? "yesterday" : "today";
  const range = RANGES.find((r) => r.key === rawRange) ?? RANGES[1];

  // eslint-disable-next-line react-hooks/purity -- server component, rendered once per request
  const now = Date.now();
  const actions = (
    <>
      <nav aria-label="Date range" className="flex gap-1 rounded-lg border border-border bg-surface p-1">
        {RANGES.map((r) => (
          <Link
            key={r.key}
            href={`/admin?range=${r.key}`}
            aria-current={r.key === range.key ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
              r.key === range.key ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-background"
            }`}
          >
            {r.label}
          </Link>
        ))}
      </nav>
      <a
        href="/"
        target="_blank"
        rel="noopener"
        className="inline-flex min-h-10 items-center rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-background"
        title="Open the public site in a new tab"
      >
        View site ↗
      </a>
      <a
        href="/student/my-courses"
        target="_blank"
        rel="noopener"
        className="inline-flex min-h-10 items-center rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-background"
        title="My Learning as a student sees it, with your own enrollments. Enroll in a course to walk through it as a learner."
      >
        Student view ↗
      </a>
      <Link
        href="/instructor/courses/new"
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <PlusIcon className="h-4 w-4" />
        New course
      </Link>
      <LogoutButton />
    </>
  );
  const description = (
    <>
      {formatDay(new Date(now).toISOString(), { weekday: "long", day: "numeric", month: "long" })} · figures for the{" "}
      {range.long}
    </>
  );

  // Everything comes from one endpoint, so a failure here would otherwise
  // take the whole page to the admin error screen. Keep the page (title,
  // range picker, nav) and show an inline card with a retry instead; a 401
  // still goes to /login (settledOrNull).
  const [dashboard, daily] = await Promise.allSettled([
    apiFetch<AdminDashboard>(`/api/admin/dashboard?range=${range.key}`),
    apiFetch<DailyReport>(`/api/admin/reports/daily?day=${reportDay}`),
  ]);
  const data = settledOrNull(dashboard, "admin dashboard");
  const dayReport = settledOrNull(daily, "daily report numbers");
  if (!data) {
    return (
      <AdminPage title="Dashboard" description={description} actions={actions}>
        <section
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-l-4 border-border border-l-danger bg-surface p-5"
        >
          <h2 className="text-base font-semibold text-foreground">The dashboard figures couldn&apos;t load</h2>
          <p className="text-sm text-muted">
            Something went wrong while fetching the numbers. Try again, or open a section from the menu.
          </p>
          <RetryButton />
        </section>
      </AdminPage>
    );
  }
  const { kpis, counts } = data;
  const subsNet = kpis.active_subscriptions.current - kpis.active_subscriptions.previous;
  const previousLabel = `previous ${range.label}`;

  const weekLabel = (iso: string) => formatDay(`${iso}T00:00:00Z`, { day: "numeric", month: "short", timeZone: "UTC" });
  const revenuePoints = data.weekly.map((w) => ({
    label: weekLabel(w.week_start),
    value: Number(w.revenue),
    display: formatMoney(w.revenue),
  }));
  const enrollmentPoints = data.weekly.map((w) => ({
    label: weekLabel(w.week_start),
    value: w.enrollments,
    display: `${w.enrollments} enrollment${w.enrollments === 1 ? "" : "s"}`,
  }));
  const revenueTotal = data.weekly.reduce((sum, w) => sum + Number(w.revenue), 0);
  const enrollmentTotal = data.weekly.reduce((sum, w) => sum + w.enrollments, 0);

  const catalog = [
    { label: "Courses", value: `${counts.published_courses} / ${counts.courses}`, hint: "published", href: "/admin/courses" },
    { label: "Classrooms", value: String(counts.classrooms), href: "/admin/classrooms" },
    { label: "Upcoming events", value: String(counts.upcoming_events), href: "/admin/events" },
    { label: "Learning paths", value: String(counts.learning_paths), href: "/admin/learning-paths" },
    { label: "Certifications", value: String(counts.certifications), href: "/admin/certifications" },
    { label: "Jobs", value: `${counts.open_jobs} / ${counts.jobs}`, hint: "open", href: "/admin/jobs" },
    { label: "Candidates", value: String(counts.candidates), href: "/admin/candidates" },
  ];

  return (
    <AdminPage
      title="Dashboard"
      description={description}
      actions={actions}
    >
      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Revenue" value={formatMoney(kpis.revenue.current)} href="/admin/orders">
          <Delta changePercent={kpis.revenue.change_percent} suffix={previousLabel} />
        </KpiCard>
        <KpiCard label="New enrollments" value={String(kpis.new_enrollments.current)} href="/admin/enrollments">
          <Delta changePercent={kpis.new_enrollments.change_percent} suffix={previousLabel} />
        </KpiCard>
        <KpiCard label="Active learners" value={String(kpis.active_learners.current)} href="/admin/analytics">
          <Delta changePercent={kpis.active_learners.change_percent} suffix={previousLabel} />
        </KpiCard>
        <KpiCard label="Active subscriptions" value={String(kpis.active_subscriptions.current)} href="/admin/premium">
          <span
            className={`text-sm font-medium ${
              subsNet > 0
                ? "text-success"
                : subsNet < 0
                  ? "text-danger"
                  : "text-muted"
            }`}
          >
            {subsNet === 0 ? "No net change" : `${subsNet > 0 ? "▲" : "▼"} ${Math.abs(subsNet)} net ${subsNet > 0 ? "new" : "lost"}`}{" "}
            in {range.long}
            {/* previous is reconstructed from cancellations, so reactivations skew it */}
            <span className="text-muted"> (approx.)</span>
          </span>
        </KpiCard>
      </section>

      {dayReport && (
        <Card
          title={reportDay === "today" ? "Today so far" : "Yesterday"}
          action={
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="text-muted">
                {formatDay(`${dayReport.day}T12:00:00Z`, { weekday: "short", day: "numeric", month: "short" })} · India time
              </span>
              <nav aria-label="Day" className="flex rounded-lg border border-border p-0.5">
                {(["today", "yesterday"] as const).map((d) => (
                  <Link
                    key={d}
                    href={`/admin?range=${range.key}&day=${d}`}
                    aria-current={d === reportDay ? "page" : undefined}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${d === reportDay ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-background"}`}
                  >
                    {d === "today" ? "Today" : "Yesterday"}
                  </Link>
                ))}
              </nav>
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
            {DAY_TILES.map((t) => (
              <DayTile
                key={t.key}
                label={t.label}
                now={dayReport.current[t.key]}
                before={dayReport.previous[t.key]}
                href={t.href}
                badWhenUp={t.badWhenUp}
                note={
                  t.key === "visitors" && dayReport.current.bot_visitors !== undefined
                    ? `${dayReport.current.bot_visitors.toLocaleString("en-IN")} bots not counted`
                    : undefined
                }
              />
            ))}
          </div>
          <p className="text-xs text-muted">
            The same numbers as the daily report email (sent at 9 AM for the day before).{" "}
            <Link href="/admin/notifications" className="underline hover:text-foreground">
              Email me today&apos;s report
            </Link>
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <Card
          title="Needs attention"
          className="xl:col-span-2"
          action={
            <span className="text-sm text-muted">
              {data.attention.length} item{data.attention.length === 1 ? "" : "s"}
            </span>
          }
        >
          {data.attention.length === 0 ? (
            <p className="text-sm text-muted">Nothing needs attention right now.</p>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {data.attention.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
                  >
                    <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${SEVERITY_STYLES[item.severity].dot}`} />
                    <span className="sr-only">{SEVERITY_STYLES[item.severity].label}: </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm font-medium text-foreground">{item.title}</span>
                      <span className="truncate text-xs text-muted">{item.detail}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-foreground">
                      {item.cta} <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Revenue & enrollments"
          className="xl:col-span-3"
          action={<span className="text-sm text-muted">Last 12 weeks</span>}
        >
          <WeeklyBarsChart
            title="Revenue"
            points={revenuePoints}
            barClassName="bg-accent"
            total={`${formatMoney(revenueTotal)} total`}
          />
          <WeeklyBarsChart
            title="Enrollments"
            points={enrollmentPoints}
            barClassName="bg-blue-600 dark:bg-blue-400"
            total={`${enrollmentTotal} total`}
          />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <Card
          title="Latest orders"
          className="xl:col-span-3"
          action={
            <Link href="/admin/orders" className={cardLinkClass}>
              All orders <span aria-hidden="true">→</span>
            </Link>
          }
        >
          {data.latest_orders.length === 0 ? (
            <p className="text-sm text-muted">No orders yet.</p>
          ) : (
            <div className="-mx-4 overflow-x-auto sm:-mx-5">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted">
                    <th scope="col" className="px-4 py-2 font-semibold sm:px-5">Customer</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Item</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Amount</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-2 font-semibold sm:pr-5">When</th>
                  </tr>
                </thead>
                <tbody>
                  {data.latest_orders.map((order) => (
                    <tr key={order.id} className="border-b border-border last:border-b-0">
                      <td className="px-4 py-3 sm:px-5">
                        <Link href={`/admin/users/${order.user_id}`} className="flex flex-col rounded hover:underline focus-visible:outline-2 focus-visible:outline-accent">
                          <span className="font-medium text-foreground">{order.customer_name}</span>
                          <span className="text-xs text-muted">{order.customer_email}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-foreground">{order.item_title}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-foreground">{formatMoney(order.amount, order.currency)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ORDER_STATUS_STYLES[order.status]}`}>
                          {ORDER_STATUS_LABELS[order.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted sm:pr-5">
                        <time dateTime={order.created_at}>{relativeTime(order.created_at, now)}</time>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card
          title="Upcoming events"
          className="xl:col-span-2"
          action={
            <Link href="/admin/events" className={cardLinkClass}>
              Manage
            </Link>
          }
        >
          {data.upcoming_events.length === 0 ? (
            <p className="text-sm text-muted">No upcoming events scheduled.</p>
          ) : (
            <ul className="flex flex-col">
              {data.upcoming_events.map((event) => (
                <li key={event.id} className="border-t border-border pt-3 first:border-t-0 first:pt-0 [&+li]:mt-3">
                  <Link
                    href={`/admin/events/${event.id}/edit`}
                    className="flex items-center gap-3 rounded-lg hover:bg-background focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <time
                      dateTime={event.starts_at}
                      className="flex w-12 shrink-0 flex-col items-center rounded-lg border border-border bg-background py-1.5"
                    >
                      <span className="text-[11px] font-semibold uppercase text-muted">
                        {formatDay(event.starts_at, { month: "short" })}
                      </span>
                      <strong className="text-lg leading-tight text-foreground">
                        {formatDay(event.starts_at, { day: "numeric" })}
                      </strong>
                    </time>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <strong className="truncate text-sm text-foreground">{event.title}</strong>
                      <span className="text-xs text-muted">
                        {formatDay(event.starts_at, { weekday: "short", hour: "numeric", minute: "2-digit" })} ·{" "}
                        {event.registration_count} registered
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <section aria-label="Catalog at a glance" className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Catalog at a glance</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {catalog.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex flex-col gap-0.5 rounded-xl border border-border bg-surface px-4 py-3 hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="text-xs text-muted">{item.label}</span>
              <span className="text-lg font-semibold text-foreground">
                {item.value}
                {item.hint && <span className="ml-1 text-xs font-normal text-muted">{item.hint}</span>}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </AdminPage>
  );
}
