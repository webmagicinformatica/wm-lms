import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SubscriptionAdminRead } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { cancelSubscriptionAdminAction, updateSubscriptionAction } from "../../actions";
import { formatMoney } from "@/lib/format-money";

const STATUSES = ["CREATED", "ACTIVE", "HALTED", "CANCELLED", "COMPLETED"] as const;
const PLANS = ["TRIAL", "STANDARD", "PREMIUM"] as const;
const SOURCE_LABELS: Record<string, string> = {
  MANUAL: "Comped subscription",
  TRIAL: "Free trial",
  RAZORPAY: "Razorpay subscription",
};

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export default async function EditSubscriptionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;

  const subscription = await apiFetch<SubscriptionAdminRead>(`/api/admin/subscriptions/${id}`);
  const updateWithId = updateSubscriptionAction.bind(null, subscription.id);
  const isLive = subscription.status === "CREATED" || subscription.status === "ACTIVE";

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{subscription.user_email}</h1>
          <p className="text-xs text-muted">
            {SOURCE_LABELS[subscription.source] ?? subscription.source} · created{" "}
            {new Date(subscription.created_at).toLocaleDateString()}
          </p>
        </div>
        <Link href="/admin/subscriptions" className="text-sm text-accent hover:underline">
          &larr; Back to subscriptions
        </Link>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <form action={updateWithId} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <label className="flex flex-col gap-1 text-sm">
          Plan
          <select
            name="plan"
            defaultValue={subscription.plan}
            className="rounded-md border border-border bg-surface px-3 py-2"
          >
            {PLANS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          {!isLive && (
            <span className="text-xs text-muted">
              Plan can only be changed while the subscription is CREATED or ACTIVE.
            </span>
          )}
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Status
          <select
            name="status"
            defaultValue={subscription.status}
            className="rounded-md border border-border bg-surface px-3 py-2"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <span className="text-xs text-muted">
            A raw override for fixing drift (e.g. a missed webhook) -- doesn&apos;t touch Razorpay.
            Use &ldquo;Cancel subscription&rdquo; below for a real cancellation.
          </span>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Period end
          <input
            type="date"
            name="current_period_end"
            defaultValue={toDateInputValue(subscription.current_period_end)}
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
          <span className="text-xs text-muted">
            Informational only -- access is gated on status, not this date.
          </span>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Note
          <textarea
            name="note"
            rows={3}
            defaultValue={subscription.note ?? ""}
            placeholder="e.g. Comped for beta feedback"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 text-sm text-muted">
          <div>
            <p className="text-xs uppercase tracking-wide">Amount</p>
            <p className="text-foreground">
              {formatMoney(subscription.amount, subscription.currency)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide">Razorpay ID</p>
            <p className="truncate font-mono text-xs text-foreground">
              {subscription.razorpay_subscription_id ?? "—"}
            </p>
          </div>
        </div>

        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
      </form>

      {isLive && (
        <form action={cancelSubscriptionAdminAction.bind(null, subscription.id)}>
          <SubmitButton className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-600">
            Cancel subscription
          </SubmitButton>
        </form>
      )}
    </main>
  );
}
