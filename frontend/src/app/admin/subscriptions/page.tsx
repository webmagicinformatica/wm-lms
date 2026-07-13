import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SubscriptionAdminRead, SubscriptionSummary } from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";
import { SubmitButton } from "@/components/ui/submit-button";
import { grantManualSubscriptionAction } from "./actions";

const STATUSES = ["CREATED", "ACTIVE", "HALTED", "CANCELLED", "COMPLETED"] as const;
const PLANS = ["TRIAL", "STANDARD", "PREMIUM"] as const;
const PLAN_LABELS: Record<string, string> = { TRIAL: "Trial", STANDARD: "Standard", PREMIUM: "Premium" };

export default async function AdminSubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; plan?: string; q?: string }>;
}) {
  await requireRole("ADMIN");
  const { status, plan, q } = await searchParams;

  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (plan) query.set("plan", plan);
  if (q) query.set("q", q);
  const qs = query.toString();

  const [summary, subscriptions] = await Promise.all([
    apiFetch<SubscriptionSummary>("/api/admin/subscriptions/summary"),
    apiFetch<SubscriptionAdminRead[]>(`/api/admin/subscriptions${qs ? `?${qs}` : ""}`),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <h1 className="text-xl font-semibold">Subscriptions</h1>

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
        <form
          action={grantManualSubscriptionAction}
          className="flex flex-wrap items-end gap-3"
        >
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
            <select name="status" defaultValue={status ?? ""} className="rounded-md border border-border bg-surface px-3 py-2">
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
            <select name="plan" defaultValue={plan ?? ""} className="rounded-md border border-border bg-surface px-3 py-2">
              <option value="">All</option>
              {PLANS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Email search
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="user@example.com"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <button
            type="submit"
            className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
          >
            Apply
          </button>
        </form>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">All Subscriptions</h2>
        {subscriptions.length === 0 ? (
          <p className="text-sm text-muted">No subscriptions match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2 pr-3">User</th>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Source</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2 pr-3">Note</th>
                  <th className="py-2 pr-3" />
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => (
                  <tr key={sub.id} className="border-b border-border hover:bg-surface">
                    <td className="py-2 pr-3">
                      <Link
                        href={`/admin/subscriptions/${sub.id}/edit`}
                        className="font-medium text-accent hover:underline"
                      >
                        {sub.user_email}
                      </Link>
                    </td>
                    <td className="py-2 pr-3">{sub.plan}</td>
                    <td className="py-2 pr-3">{sub.status}</td>
                    <td className="py-2 pr-3 text-xs text-muted">
                      {sub.source}
                      {sub.granted_by_admin_id && <div>comped</div>}
                    </td>
                    <td className="py-2 pr-3">
                      {sub.currency} {sub.amount}
                    </td>
                    <td className="py-2 pr-3 max-w-[200px] truncate text-xs text-muted" title={sub.note ?? ""}>
                      {sub.note ?? "—"}
                    </td>
                    <td className="py-2 pr-3 flex items-center gap-2">
                      <Link
                        href={`/admin/subscriptions/${sub.id}/edit`}
                        className="rounded-md border border-border px-2 py-1 text-xs hover:bg-background"
                      >
                        Edit
                      </Link>
                      {sub.plan === "PREMIUM" && (
                        <Link
                          href={`/admin/candidates?q=${encodeURIComponent(sub.user_email)}`}
                          className="rounded-md border border-border px-2 py-1 text-xs hover:bg-background"
                        >
                          View candidate
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
