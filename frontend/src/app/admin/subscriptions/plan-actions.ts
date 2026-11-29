"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { SiteFeatures, SubscriptionPlan, SubscriptionPlanDefinitionAdmin } from "@/lib/types";
import { PLAN_FEATURE_KEYS } from "@/lib/plan-features";

function editPath() {
  return "/admin/subscriptions?tab=plans";
}

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${editPath()}&error=${encodeURIComponent(message)}`);
}

export async function updatePlanDefinitionAction(plan: SubscriptionPlan, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const price = String(formData.get("price") ?? "").trim();
  const features = String(formData.get("features") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const featureFlags = Object.fromEntries(
    PLAN_FEATURE_KEYS.map(({ key }) => [key, formData.get(`feature_${key}`) === "on"]),
  );

  try {
    await apiFetch<SubscriptionPlanDefinitionAdmin>(`/api/admin/subscription-plans/${plan}`, {
      method: "PATCH",
      body: JSON.stringify({ name, price, features, feature_flags: featureFlags }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath("/admin/subscriptions");
  revalidatePath("/pricing");
  redirect(editPath());
}

/** Premium Career = the PREMIUM plan (name, 30-day and 1-year pass prices,
 * feature list shown on /premium) + the on-sale switch in Site Features. */
export async function updatePremiumCareerAction(formData: FormData) {
  const features = String(formData.get("features") ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  try {
    await apiFetch<SubscriptionPlanDefinitionAdmin>("/api/admin/subscription-plans/PREMIUM", {
      method: "PATCH",
      body: JSON.stringify({
        name: String(formData.get("name") ?? "").trim() || "Premium Career",
        price: String(formData.get("price") ?? "").trim(),
        yearly_price: String(formData.get("yearly_price") ?? "").trim(),
        features,
      }),
    });
    const current = await apiFetch<SiteFeatures>("/api/admin/site-features");
    await apiFetch<SiteFeatures>("/api/admin/site-features", {
      method: "PUT",
      body: JSON.stringify({ ...current, premium_enabled: formData.get("premium_enabled") === "on" }),
    });
  } catch (err) {
    handleActionError(err);
  }
  revalidatePath("/", "layout");
  redirect(`${editPath()}&saved=premium`);
}
