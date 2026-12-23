import type { Metadata } from "next";
import Link from "next/link";

import { AdminNotice } from "@/components/admin/admin-notice";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminPageTabs } from "@/components/admin/admin-page-tabs";
import { SubmitButton } from "@/components/ui/submit-button";
import { apiFetch } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import { PLAN_FEATURE_KEYS } from "@/lib/plan-features";
import { getSiteFeatures } from "@/lib/site-features";
import type { SiteFeatures, SubscriptionPlanDefinitionAdmin } from "@/lib/types";
import { PREMIUM_TABS, SITE_TIME_ZONE } from "../premium-shared";
import { updatePlanDefinitionAction, updatePremiumCareerAction } from "./actions";

export const metadata: Metadata = { title: "Premium plan & prices" };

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
            The plan learners buy on <span className="font-mono text-xs">/premium</span>: monthly auto-pay at the 30-day price
            (renews each month until cancelled), or a 30-day or 1-year pass (one-time payment, no auto-renew). Every member
            shows on the Members tab.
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
      {saved && <AdminNotice tone="success">Saved. Changes are live now.</AdminNotice>}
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
            30-day pass and monthly auto-pay (₹)
            <input name="price" type="number" min="1" step="1" defaultValue={Number(plan.price)} required className={field} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            1-year pass (₹)
            <input name="yearly_price" type="number" min="1" step="1" defaultValue={Number(plan.yearly_price ?? 2999)} required className={field} />
          </label>
        </div>
        <AutopayPlanInfo plan={plan} />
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
            <Link href="/admin/premium" className="text-accent underline">Members</Link> ·{" "}
            <Link href="/premium" target="_blank" className="text-accent underline">View the Premium page ↗</Link>
          </span>
        </div>
      </form>
    </section>
  );
}

/** Monthly auto-pay (P7-01): the Razorpay plan it charges on. Made on the first
 * sign-up after the 30-day price changes; members already on auto-pay keep the
 * price they signed up at. */
function AutopayPlanInfo({ plan }: { plan: SubscriptionPlanDefinitionAdmin }) {
  const current = plan.autopay_plan_amount != null && Number(plan.autopay_plan_amount) === Number(plan.price);
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border bg-background px-3 py-2.5 text-sm">
      <span className="font-medium">Monthly auto-pay (Razorpay subscription)</span>
      <span className="text-xs text-muted">
        {plan.autopay_razorpay_plan_id ? (
          <>
            Razorpay plan <span className="font-mono">{plan.autopay_razorpay_plan_id}</span>, made for ₹
            {Number(plan.autopay_plan_amount ?? 0)}/month.{" "}
            {current
              ? "New sign-ups use it."
              : "The price has changed since: the next sign-up creates a new plan at the new price."}
          </>
        ) : (
          "No Razorpay plan yet: one is created at the 30-day price on the first auto-pay sign-up."
        )}{" "}
        A price change only affects new sign-ups; members already on auto-pay keep their price. Needs Subscriptions and UPI
        AutoPay switched on in the Razorpay dashboard (see the handoff doc).
      </span>
    </div>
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
      {error && <AdminNotice tone="error">{error}</AdminNotice>}

      {premium && <PremiumCareerCard plan={premium} features={features} saved={saved} />}

      {legacy.length > 0 && (
        <>
          <div>
            <h2 className="text-base font-semibold">Legacy plans: monthly subscriptions (Pricing page)</h2>
            <p className="text-sm text-muted">
              Older auto-renewing plans. They are no longer sold (the Pricing page shows Premium, single courses and single mock
              tests); existing subscribers keep theirs. Shown only while the Subscriptions switch is on in{" "}
              <Link href="/admin/site-features" className="text-accent underline">Site Features</Link>; switch it off and this
              section hides again (their data is kept).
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
                <p>Last updated {new Date(plan.updated_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: SITE_TIME_ZONE })}</p>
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

export default async function AdminPremiumPlanPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, saved } = await searchParams;
  const [plans, features] = await Promise.all([
    apiFetch<SubscriptionPlanDefinitionAdmin[]>("/api/admin/subscription-plans"),
    getSiteFeatures(),
  ]);

  return (
    <AdminPage
      title="Premium"
      description="The Premium plan learners buy: on/off, the 30-day and 1-year pass prices, and what's included."
      tabs={<AdminPageTabs tabs={PREMIUM_TABS} />}
    >
      {saved === "legacy" && <AdminNotice tone="success">Plan saved.</AdminNotice>}
      <PlansTab plans={plans} error={error} features={features} saved={saved === "premium"} />
    </AdminPage>
  );
}
