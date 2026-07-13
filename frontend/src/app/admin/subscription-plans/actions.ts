"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { SubscriptionPlan, SubscriptionPlanDefinitionAdmin } from "@/lib/types";
import { PLAN_FEATURE_KEYS } from "@/lib/plan-features";

function editPath() {
  return "/admin/subscription-plans";
}

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${editPath()}?error=${encodeURIComponent(message)}`);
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

  revalidatePath("/admin/subscription-plans");
  revalidatePath("/pricing");
  redirect(editPath());
}
