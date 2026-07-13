import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SubscriptionPlanDefinitionAdmin } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { PLAN_FEATURE_KEYS } from "@/lib/plan-features";
import { updatePlanDefinitionAction } from "./actions";

export default async function AdminSubscriptionPlansPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;

  const plans = await apiFetch<SubscriptionPlanDefinitionAdmin[]>("/api/admin/subscription-plans");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div>
        <h1 className="text-xl font-semibold">Subscription Plans</h1>
        <p className="text-sm text-muted">
          Edit the Trial, Standard, and Premium tiers shown on{" "}
          <span className="font-mono text-xs">/pricing</span>.
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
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
                    Changing this creates a new Razorpay plan for future checkouts. Current
                    subscribers keep billing at their original price.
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
                  Razorpay plan:{" "}
                  <span className="font-mono">{plan.razorpay_plan_id ?? "not configured"}</span>
                </p>
                <p>Last updated {new Date(plan.updated_at).toLocaleString()}</p>
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
