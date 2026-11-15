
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
import { updatePlanDefinitionAction } from "./plan-actions";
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
}: {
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
              <option value="TRIAL">Trial</option>
              <option value="STANDARD">Standard</option>
              <option value="PREMIUM">Premium</option>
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

function PlansTab({ plans, error }: { plans: SubscriptionPlanDefinitionAdmin[]; error?: string }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted">
        Edit the Trial, Standard, and Premium tiers shown on <span className="font-mono text-xs">/pricing</span>.
      </p>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl">
        {plans.map((plan) => {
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
    sort?: string;
    dir?: string;
    page?: string;
    page_size?: string;
  }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { tab, status, plan, q, error } = params;
  const { page, pageSize } = parsePageParams(params);
  const sort = parseSort(params, SUBSCRIPTION_SORT_KEYS, { key: "date", dir: "desc" });

  const [summary, { items: subscriptions, total }, plans] = await Promise.all([
    apiFetch<SubscriptionSummary>("/api/admin/subscriptions/summary"),
    apiFetch<Paginated<SubscriptionAdminRead>>(
      `/api/admin/subscriptions${buildQuery({ status, plan, q, sort: sort.key, dir: sort.dir, page, page_size: pageSize })}`,
    ),
    apiFetch<SubscriptionPlanDefinitionAdmin[]>("/api/admin/subscription-plans"),
  ]);

  return (
    <AdminPage
      title="Subscriptions"
      description="Active and past member subscriptions, and the plans members can subscribe to."
      tabs={<AdminPageTabs tabs={COMMERCE_TABS} />}
    >

      <EditorTabs
        defaultTabId={tab === "plans" ? "plans" : "subscriptions"}
        tabs={[
          {
            id: "subscriptions",
            label: "Subscriptions",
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
              />
            ),
          },
          {
            id: "plans",
            label: "Plans",
            content: <PlansTab plans={plans} error={error} />,
          },
        ]}
      />
    </AdminPage>
  );
}
