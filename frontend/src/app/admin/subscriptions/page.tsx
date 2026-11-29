
import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import {
  Paginated,
  SubscriptionAdminRead,
  SubscriptionPlanDefinitionAdmin,
  SubscriptionSummary,
} from "@/lib/types";
import { buildQuery, parsePageParams, parseSort, SortState } from "@/lib/admin-list-params";
import { DownloadIcon } from "@/components/ui/icons";
import { AdminSubscriptionsTable } from "@/components/admin/admin-subscriptions-table";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import { StatTile } from "@/components/admin/stat-tile";
import { EditorTabs } from "@/components/admin/editor-tabs";
import { SubmitButton } from "@/components/ui/submit-button";
import { PLAN_FEATURE_KEYS } from "@/lib/plan-features";
import { grantManualSubscriptionAction } from "./actions";
import { updatePlanDefinitionAction, updatePremiumCareerAction } from "./plan-actions";
import Link from "next/link";
import { getSiteFeatures } from "@/lib/site-features";
import type { SiteFeatures } from "@/lib/types";
import { AdminPageTabs, COMMERCE_TABS } from "@/components/admin/admin-page-tabs";
import { AdminPage } from "@/components/admin/admin-page";

const STATUSES = ["CREATED", "ACTIVE", "HALTED", "CANCELLED", "COMPLETED"] as const;
const PLANS = ["TRIAL", "STANDARD", "PREMIUM"] as const;
const PLAN_LABELS: Record<string, string> = { TRIAL: "Trial", STANDARD: "Standard", PREMIUM: "Premium" };
const SUBSCRIPTION_SORT_KEYS = ["date", "amount", "period_end", "email"] as const;
type SubscriptionSortKey = (typeof SUBSCRIPTION_SORT_KEYS)[number];

function SubscriptionsTab({
  summary,
  subscriptions,
  total,
  page,
  pageSize,
  sort,
  status,
  plan,
  q,
  legacyPlans,
}: {
  legacyPlans: boolean;
  summary: SubscriptionSummary;
  subscriptions: SubscriptionAdminRead[];
  total: number;
  page: number;
  pageSize: number;
  sort: SortState<SubscriptionSortKey>;
  status?: string;
  plan?: string;
  q?: string;
}) {
  const urlState: Record<string, string | undefined> = {
    tab: "subscriptions",
    status,
    plan,
    q,
    sort: sort.key === "date" && sort.dir === "desc" ? undefined : sort.key,
    dir: sort.key === "date" && sort.dir === "desc" ? undefined : sort.dir,
    page_size: pageSize === 25 ? undefined : String(pageSize),
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-4">
        <StatTile label="Active subscribers" value={String(summary.active_count)} />
        <StatTile label="MRR" value={`₹${summary.mrr}`} />
        {PLANS.map((p) => {
          const planSummary = summary.by_plan.find((row) => row.plan === p);
          return (
            <StatTile
              key={p}
              label={`${PLAN_LABELS[p]} active`}
              value={`${planSummary?.active_count ?? 0} (₹${planSummary?.mrr ?? "0"})`}
            />
          );
        })}
      </div>

      <section className="rounded-md border border-border p-4">
        <h2 className="mb-4 text-lg font-semibold">Grant subscription manually</h2>
        <form action={grantManualSubscriptionAction} className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Email
            <input
              name="email"
              type="email"
              required
              placeholder="student@example.com"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Plan
            <select name="plan" className="rounded-md border border-border bg-surface px-3 py-2">
              <option value="PREMIUM">Premium Career</option>
              {legacyPlans && (
                <>
                  <option value="TRIAL">Trial (monthly plans)</option>
                  <option value="STANDARD">Standard (monthly plans)</option>
                </>
              )}
            </select>
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Note
            <input
              name="note"
              placeholder="e.g. Comped for beta feedback"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <SubmitButton className="rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
            Grant
          </SubmitButton>
        </form>
      </section>

      <section className="rounded-md border border-border p-4">
        <h2 className="mb-4 text-lg font-semibold">Filter</h2>
        <form className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Status
            <select
              name="status"
              defaultValue={status ?? ""}
              className="rounded-md border border-border bg-surface px-3 py-2"
            >
              <option value="">All</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Plan
            <select
              name="plan"
              defaultValue={plan ?? ""}
              className="rounded-md border border-border bg-surface px-3 py-2"
            >
              <option value="">All</option>
              {PLANS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Name or email
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="user@example.com"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <button type="submit" className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background">
            Apply
          </button>
        </form>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">All Subscriptions</h2>
            <p className="text-sm text-muted">{total} matching</p>
          </div>
          <a
            href={`/admin/subscriptions/export${buildQuery({ status, plan, q })}`}
            download
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
          >
            <DownloadIcon className="h-4 w-4" />
            Download CSV
          </a>
        </div>
        {subscriptions.length === 0 ? (
          <p className="text-sm text-muted">No subscriptions match these filters.</p>
        ) : (
          <AdminSubscriptionsTable
            subscriptions={subscriptions}
            sort={sort}
            basePath="/admin/subscriptions"
            searchParams={urlState}
          />
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PageSizeSelect pageSize={pageSize} basePath="/admin/subscriptions" searchParams={urlState} />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            basePath="/admin/subscriptions"
            searchParams={{ ...urlState, page_size: String(pageSize) }}
          />
        </div>
      </section>
    </div>
  );
}

function PremiumCareerCard({
  plan,
  features,
  saved,
}: {
  plan: SubscriptionPlanDefinitionAdmin;
  features: SiteFeatures;
  saved: boolean;
}) {
  const on = features.premium_enabled;
  const field = "rounded-md border border-border bg-surface px-3 py-2";
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{plan.name}</h2>
          <p className="text-sm text-muted">
            The plan learners buy on <span className="font-mono text-xs">/premium</span>: a 30-day or 1-year pass (one-time
            payment, no auto-renew). Every pass bought shows on the Subscriptions tab as plan &quot;Premium&quot;.
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            on ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-red-500/10 text-red-700 dark:text-red-400"
          }`}
        >
          {on ? "On sale" : "Off: hidden from learners"}
        </span>
      </div>
      {saved && (
        <p className="rounded bg-emerald-500/10 p-2 text-sm text-emerald-700 dark:text-emerald-400">Saved. Changes are live now.</p>
      )}
      <form action={updatePremiumCareerAction} className="flex flex-col gap-4">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="premium_enabled" defaultChecked={on} className="h-4 w-4" />
          Sell this plan on the site
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">
            Plan name
            <input name="name" defaultValue={plan.name} required maxLength={100} className={field} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            30-day pass (₹)
            <input name="price" type="number" min="1" step="1" defaultValue={Number(plan.price)} required className={field} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            1-year pass (₹)
            <input name="yearly_price" type="number" min="1" step="1" defaultValue={Number(plan.yearly_price ?? 1999)} required className={field} />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          What&apos;s included (shown on the Premium page)
          <textarea name="features" rows={8} defaultValue={plan.features.join("\n")} className={`${field} font-mono text-xs`} />
          <span className="text-xs text-muted">
            One per line as <span className="font-mono">Title: description</span>. End a line with{" "}
            <span className="font-mono">(coming soon)</span> to show it with a Coming soon tag.
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton className="rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
            Save plan
          </SubmitButton>
          <span className="text-xs text-muted">
            New prices apply to new purchases; passes already bought keep their end date.{" "}
            <Link href="/admin/premium" className="text-accent underline">Premium members</Link> ·{" "}
            <Link href="/premium" target="_blank" className="text-accent underline">View the Premium page ↗</Link>
          </span>
        </div>
      </form>
    </section>
  );
}

function PlansTab({
  plans,
  error,
  features,
  saved,
}: {
  plans: SubscriptionPlanDefinitionAdmin[];
  error?: string;
  features: SiteFeatures;
  saved: boolean;
}) {
  const premium = plans.find((p) => p.plan === "PREMIUM");
  // Trial/Standard are the older auto-renewing monthly plans (Pricing page);
  // they're only shown while the Subscriptions switch is on.
  const legacy = features.subscriptions_enabled ? plans.filter((p) => p.plan !== "PREMIUM") : [];
  return (
    <div className="flex flex-col gap-6">
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      {premium && <PremiumCareerCard plan={premium} features={features} saved={saved} />}

      {legacy.length > 0 && (
        <>
          <div>
            <h2 className="text-base font-semibold">Monthly subscription plans (Pricing page)</h2>
            <p className="text-sm text-muted">
              Auto-renewing plans on <span className="font-mono text-xs">/pricing</span>, shown because the Subscriptions switch is on
              in <Link href="/admin/site-features" className="text-accent underline">Site Features</Link>.
            </p>
          </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl">
        {legacy.map((plan) => {
          const updateWithPlan = updatePlanDefinitionAction.bind(null, plan.plan);
          return (
            <section
              key={plan.plan}
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm"
            >
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{plan.plan}</h2>

              <form action={updateWithPlan} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-sm">
                  Name
                  <input
                    name="name"
                    defaultValue={plan.name}
                    required
                    className="rounded-md border border-border bg-surface px-3 py-2"
                  />
                </label>

                <label className="flex flex-col gap-1 text-sm">
                  Price ({plan.currency} / month)
                  <input
                    name="price"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={plan.price}
                    required
                    className="rounded-md border border-border bg-surface px-3 py-2"
                  />
                  <span className="text-xs text-muted">
                    Changing this creates a new Razorpay plan for future checkouts. Current subscribers keep
                    billing at their original price.
                  </span>
                </label>

                <label className="flex flex-col gap-1 text-sm">
                  Features (one per line)
                  <textarea
                    name="features"
                    rows={6}
                    defaultValue={plan.features.join("\n")}
                    className="rounded-md border border-border bg-surface px-3 py-2"
                  />
                </label>

                <div className="flex flex-col gap-1.5 text-sm">
                  <span className="text-foreground">Gated features</span>
                  {PLAN_FEATURE_KEYS.map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name={`feature_${key}`}
                        defaultChecked={plan.feature_flags[key] ?? false}
                        className="h-4 w-4 rounded border-border"
                      />
                      {label}
                    </label>
                  ))}
                  <span className="text-xs text-muted">
                    Unchecked features return a 403 for subscribers on this plan (staff always pass).
                  </span>
                </div>

                <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                  Save
                </SubmitButton>
              </form>

              <div className="border-t border-border pt-3 text-xs text-muted">
                <p>
                  Razorpay plan: <span className="font-mono">{plan.razorpay_plan_id ?? "not configured"}</span>
                </p>
                <p>Last updated {new Date(plan.updated_at).toLocaleString()}</p>
              </div>
            </section>
          );
        })}
      </div>
        </>
      )}
    </div>
  );
}

export default async function AdminSubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    status?: string;
    plan?: string;
    q?: string;
    error?: string;
    saved?: string;
    sort?: string;
    dir?: string;
    page?: string;
    page_size?: string;
  }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { tab, status, plan, q, error, saved } = params;
  const { page, pageSize } = parsePageParams(params);
  const sort = parseSort(params, SUBSCRIPTION_SORT_KEYS, { key: "date", dir: "desc" });

  const [summary, { items: subscriptions, total }, plans, features] = await Promise.all([
    apiFetch<SubscriptionSummary>("/api/admin/subscriptions/summary"),
    apiFetch<Paginated<SubscriptionAdminRead>>(
      `/api/admin/subscriptions${buildQuery({ status, plan, q, sort: sort.key, dir: sort.dir, page, page_size: pageSize })}`,
    ),
    apiFetch<SubscriptionPlanDefinitionAdmin[]>("/api/admin/subscription-plans"),
    getSiteFeatures(),
  ]);

  return (
    <AdminPage
      title="Premium & Subscriptions"
      description="The Premium Career plan (prices, what's included, on/off) and every member's pass."
      tabs={<AdminPageTabs tabs={COMMERCE_TABS} />}
    >

      <EditorTabs
        defaultTabId={tab === "plans" ? "plans" : "subscriptions"}
        tabs={[
          {
            id: "subscriptions",
            label: "Members' passes",
            content: (
              <SubscriptionsTab
                summary={summary}
                subscriptions={subscriptions}
                total={total}
                page={page}
                pageSize={pageSize}
                sort={sort}
                status={status}
                plan={plan}
                q={q}
                legacyPlans={features.subscriptions_enabled}
              />
            ),
          },
          {
            id: "plans",
            label: "Plan & prices",
            content: <PlansTab plans={plans} error={error} features={features} saved={saved === "premium"} />,
          },
        ]}
      />
    </AdminPage>
  );
}
