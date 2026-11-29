import type { Metadata } from "next";
import Link from "next/link";

import { AdminNotice } from "@/components/admin/admin-notice";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminPageTabs } from "@/components/admin/admin-page-tabs";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import { Pagination } from "@/components/admin/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { DownloadIcon, SearchIcon, SparkleIcon } from "@/components/ui/icons";
import { SubmitButton } from "@/components/ui/submit-button";
import { buildQuery, parsePageParams, parseSort } from "@/lib/admin-list-params";
import { apiFetch } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import { getSiteFeatures } from "@/lib/site-features";
import { grantPremiumAction } from "./actions";
import { PremiumMembersTable } from "./members-table";
import { MEMBER_FILTERS, PREMIUM_TABS, type MemberFilter, type PremiumMemberPage } from "./premium-shared";

export const metadata: Metadata = { title: "Premium" };

const BASE_PATH = "/admin/premium";
const SORT_KEYS = ["started", "ends", "email"] as const;
const FIELD = "min-h-10 rounded-md border border-border bg-surface px-3 py-2 text-sm";

type Params = {
  show?: string;
  q?: string;
  sort?: string;
  dir?: string;
  page?: string;
  page_size?: string;
  notice?: string;
  error?: string;
};

export default async function AdminPremiumMembersPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const show: MemberFilter = MEMBER_FILTERS.some((f) => f.value === params.show) ? (params.show as MemberFilter) : "all";
  const q = params.q?.trim() || undefined;
  const { page, pageSize } = parsePageParams(params);
  const sort = parseSort(params, SORT_KEYS, { key: "started", dir: "desc" });

  const [data, features] = await Promise.all([
    apiFetch<PremiumMemberPage>(
      `/api/admin/premium/members${buildQuery({
        show,
        q,
        sort: sort.key,
        dir: sort.dir,
        page,
        page_size: pageSize,
      })}`,
    ),
    getSiteFeatures(),
  ]);

  const isDefaultSort = sort.key === "started" && sort.dir === "desc";
  const urlState: Record<string, string | undefined> = {
    show: show === "all" ? undefined : show,
    q,
    sort: isDefaultSort ? undefined : sort.key,
    dir: isDefaultSort ? undefined : sort.dir,
    page_size: pageSize === 25 ? undefined : String(pageSize),
  };
  const returnTo = `${BASE_PATH}${buildQuery({ ...urlState, page: page > 1 ? page : undefined })}`;
  const counts: Record<MemberFilter, number> = data.counts;
  const filterHref = (value: MemberFilter) =>
    `${BASE_PATH}${buildQuery({ ...urlState, show: value === "all" ? undefined : value })}`;
  const from = data.total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, data.total);

  return (
    <AdminPage
      title="Premium"
      description={
        <>
          Everyone with a Premium Career pass: when it ends, how they got it and whether they finished onboarding.
          {!features.premium_enabled && (
            <>
              {" "}Premium Career is <strong className="text-foreground">off</strong> right now, so nobody can buy it:{" "}
              <Link href="/admin/premium/plan" className="text-accent underline">switch it on in Plan &amp; prices</Link>.
            </>
          )}
        </>
      }
      tabs={<AdminPageTabs tabs={PREMIUM_TABS} />}
      actions={
        <a
          href={`${BASE_PATH}/export${buildQuery({ show: urlState.show, q })}`}
          download
          className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-4 text-sm font-medium hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
        >
          <DownloadIcon className="h-4 w-4" />
          Export CSV
        </a>
      }
    >
      {params.error && <AdminNotice tone="error">{params.error}</AdminNotice>}
      {params.notice && <AdminNotice tone="success">{params.notice}</AdminNotice>}

      <details className="group rounded-lg border border-border bg-surface" open={counts.all === 0}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          <span>Give someone Premium</span>
          <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-45">+</span>
        </summary>
        <form action={grantPremiumAction} className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:flex-wrap sm:items-end">
          <input type="hidden" name="return_to" value={returnTo} />
          <label className="flex flex-col gap-1 text-sm sm:w-64">
            Learner&apos;s email
            <input name="email" type="email" required autoComplete="off" placeholder="learner@example.com" className={FIELD} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            What to give
            <select name="grant" defaultValue="30" className={FIELD}>
              <option value="30">Premium · 30 days</option>
              <option value="365">Premium · 1 year</option>
              <option value="none">Premium · no end date</option>
              {features.subscriptions_enabled && (
                <>
                  <option value="TRIAL">Trial (older monthly plans)</option>
                  <option value="STANDARD">Standard (older monthly plans)</option>
                </>
              )}
            </select>
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm sm:min-w-56">
            Note (only admins see it)
            <input name="note" maxLength={400} placeholder="e.g. Comped for beta feedback" className={FIELD} />
          </label>
          <SubmitButton
            pendingLabel="Granting..."
            className="min-h-10 rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
          >
            Grant
          </SubmitButton>
          <p className="w-full text-xs text-muted">
            Granted passes are free and show as &quot;Granted&quot;. Someone who already has Premium can&apos;t get a second pass: use
            +30 days or +1 year on their row instead.
          </p>
        </form>
      </details>

      <section aria-labelledby="members-heading" className="flex flex-col gap-4">
        <h2 id="members-heading" className="sr-only">
          Members
        </h2>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Filter members" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
            {MEMBER_FILTERS.map((f) => {
              const active = f.value === show;
              return (
                <Link
                  key={f.value}
                  href={filterHref(f.value)}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-muted hover:border-foreground/40 hover:text-foreground"
                  }`}
                >
                  {f.label}
                  <span
                    className={`rounded-full px-1.5 text-xs tabular-nums ${active ? "bg-background/20" : "bg-background"}`}
                  >
                    {counts[f.value]}
                  </span>
                </Link>
              );
            })}
          </nav>
          <form role="search" className="flex gap-2 lg:w-80">
            {urlState.show && <input type="hidden" name="show" value={urlState.show} />}
            {urlState.sort && <input type="hidden" name="sort" value={urlState.sort} />}
            {urlState.dir && <input type="hidden" name="dir" value={urlState.dir} />}
            {urlState.page_size && <input type="hidden" name="page_size" value={urlState.page_size} />}
            <label className="relative flex-1">
              <span className="sr-only">Search by name or email</span>
              <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
                <SearchIcon className="h-4 w-4" />
              </span>
              <input
                type="search"
                name="q"
                defaultValue={q ?? ""}
                placeholder="Search name or email"
                className={`${FIELD} w-full pl-9`}
              />
            </label>
            <button type="submit" className="min-h-10 rounded-md border border-border px-3 text-sm font-medium hover:bg-surface">
              Search
            </button>
          </form>
        </div>

        <p className="text-sm text-muted" aria-live="polite">
          {data.total === 0
            ? "No members match."
            : `${data.total} member${data.total === 1 ? "" : "s"}${data.total > pageSize ? ` · showing ${from}–${to}` : ""}`}
          {q && (
            <>
              {" "}for &quot;{q}&quot; ·{" "}
              <Link href={`${BASE_PATH}${buildQuery({ ...urlState, q: undefined })}`} className="text-accent underline">
                clear search
              </Link>
            </>
          )}
        </p>

        {data.items.length === 0 ? (
          <EmptyState icon={<SparkleIcon />} title={counts.all === 0 ? "No Premium members yet" : "Nobody here"}>
            {counts.all === 0
              ? "When a learner buys a Premium Career pass, or you give them one above, they show up here."
              : "No member matches this filter or search."}
          </EmptyState>
        ) : (
          <PremiumMembersTable
            members={data.items}
            sort={sort}
            basePath={BASE_PATH}
            searchParams={urlState}
            returnTo={returnTo}
            flash={params.notice ?? params.error ?? ""}
          />
        )}

        {data.total > 10 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PageSizeSelect pageSize={pageSize} basePath={BASE_PATH} searchParams={urlState} />
            <Pagination
              page={page}
              pageSize={pageSize}
              total={data.total}
              basePath={BASE_PATH}
              searchParams={{ ...urlState, page_size: String(pageSize) }}
            />
          </div>
        )}
      </section>
    </AdminPage>
  );
}
