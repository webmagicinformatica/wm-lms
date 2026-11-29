import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { FEED_STATUSES, type FeedCandidate, type FeedSettings, type FeedStatus } from "@/lib/job-feed";
import { AdminPageTabs, CAREERS_TABS } from "@/components/admin/admin-page-tabs";
import { AdminListFooter } from "@/components/admin/list-footer";
import { parsePageParams } from "@/lib/admin-list-params";
import { JobFeedQueue } from "@/components/admin/job-feed/queue";
import { RunFeedButton } from "@/components/admin/job-feed/run-feed-button";

export default async function JobFeedPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const sp = await searchParams;
  const status = (FEED_STATUSES.find((s) => s.key === sp.status)?.key ?? "pending") as FeedStatus;
  const { page, pageSize } = parsePageParams(sp);
  const q = (sp.q ?? "").trim();
  const settings = await apiFetch<FeedSettings>("/api/admin/job-feed/settings");
  const list = await apiFetch<{ items: FeedCandidate[]; total: number }>(
    `/api/admin/job-feed/candidates?status=${status}&page=${page}&page_size=${pageSize}${q ? `&q=${encodeURIComponent(q)}` : ""}`,
  );
  const meta = FEED_STATUSES.find((s) => s.key === status)!;

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <AdminPageTabs tabs={CAREERS_TABS} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-xl font-semibold">Job feed</h1>
          <p className="mt-1 text-sm text-muted">
            Every morning (after 6 am India time) the site reads the public job boards of the companies in{" "}
            <Link href="/admin/job-feed/companies" className="text-accent hover:text-accent-hover">Companies</Link>, keeps
            Cloud, DevOps, AI and Python roles in India or remote, and the AI reads each one. Approve the good ones to publish
            them on the Jobs page; Apply always goes to the company&apos;s own posting. Roles that leave the company&apos;s
            board are unpublished automatically.
          </p>
          <p className="mt-2 text-sm">
            {settings.enabled ? (
              <span className="font-medium text-emerald-700 dark:text-emerald-400">Daily fetch is on.</span>
            ) : (
              <span className="font-medium text-amber-700 dark:text-amber-300">Daily fetch is off</span>
            )}{" "}
            <span className="text-muted">
              {settings.last_run_at
                ? `Last run ${new Date(settings.last_run_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}: ${settings.last_run_summary}`
                : "It hasn't run yet."}
            </span>
          </p>
        </div>
        <RunFeedButton running={settings.running} />
      </div>

      <nav aria-label="Queue" className="flex flex-wrap gap-2">
        {FEED_STATUSES.map((s) => (
          <Link
            key={s.key}
            href={`/admin/job-feed?status=${s.key}`}
            aria-current={s.key === status ? "page" : undefined}
            className={`rounded-full border px-3 py-1.5 text-sm ${
              s.key === status ? "border-accent bg-accent/10 font-semibold text-foreground" : "border-border text-muted hover:text-foreground"
            }`}
          >
            {s.label} <span className="tabular-nums">({settings.counts[s.key] ?? 0})</span>
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">{meta.help}</p>
        <form className="flex gap-2" action="/admin/job-feed">
          <input type="hidden" name="status" value={status} />
          <label htmlFor="feed-q" className="sr-only">Search titles</label>
          <input
            id="feed-q"
            name="q"
            defaultValue={q}
            placeholder="Search titles"
            className="min-h-10 w-full rounded-md border border-border bg-background px-3 text-sm sm:w-56"
          />
          <button className="rounded-md border border-border px-3 text-sm hover:border-accent/60">Search</button>
        </form>
      </div>

      <JobFeedQueue key={`${status}-${page}-${q}`} status={status} items={list.items} />
      <AdminListFooter
        page={page}
        pageSize={pageSize}
        total={list.total}
        basePath="/admin/job-feed"
        searchParams={{ status, q: q || undefined }}
      />
    </main>
  );
}
