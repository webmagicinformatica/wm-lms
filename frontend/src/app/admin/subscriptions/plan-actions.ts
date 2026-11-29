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

/** Premium Career passes (prices and the on/off switch live in Site Features). */
export async function updatePremiumCareerAction(formData: FormData) {
  try {
    const current = await apiFetch<SiteFeatures>("/api/public/site-features");
    await apiFetch<SiteFeatures>("/api/admin/site-features", {
      method: "PUT",
      body: JSON.stringify({
        live_training_enabled: current.live_training_enabled,
        subscriptions_enabled: current.subscriptions_enabled,
        all_courses_free: current.all_courses_free,
        lesson_discussions_enabled: current.lesson_discussions_enabled,
        ai_assistant_enabled: current.ai_assistant_enabled,
        premium_enabled: formData.get("premium_enabled") === "on",
        premium_monthly_price: Number(formData.get("premium_monthly_price")) || null,
        premium_yearly_price: Number(formData.get("premium_yearly_price")) || null,
      }),
    });
  } catch (err) {
    handleActionError(err);
  }
  revalidatePath("/", "layout");
  redirect(`${editPath()}&saved=premium`);
}
