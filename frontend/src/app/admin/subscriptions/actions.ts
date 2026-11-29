"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { SubscriptionAdminRead, SubscriptionPlan, SubscriptionStatus } from "@/lib/types";

function editPath(subscriptionId: string) {
  return `/admin/subscriptions/${subscriptionId}/edit`;
}

function handleActionError(subscriptionId: string, err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${editPath(subscriptionId)}?error=${encodeURIComponent(message)}`);
}

export async function updateSubscriptionAction(subscriptionId: string, formData: FormData) {
  const plan = String(formData.get("plan") ?? "") as SubscriptionPlan;
  const newStatus = String(formData.get("status") ?? "") as SubscriptionStatus;
  const periodEnd = String(formData.get("current_period_end") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  try {
    await apiFetch<SubscriptionAdminRead>(`/api/admin/subscriptions/${subscriptionId}`, {
      method: "PATCH",
      body: JSON.stringify({
        plan,
        status: newStatus,
        current_period_end: periodEnd ? new Date(periodEnd).toISOString() : null,
        note: note || null,
      }),
    });
  } catch (err) {
    handleActionError(subscriptionId, err);
  }

  revalidatePath("/admin/premium", "layout");
  redirect("/admin/premium");
}

export async function cancelSubscriptionAdminAction(subscriptionId: string) {
  try {
    await apiFetch<SubscriptionAdminRead>(`/api/admin/subscriptions/${subscriptionId}/cancel`, {
      method: "POST",
    });
  } catch (err) {
    handleActionError(subscriptionId, err);
  }

  revalidatePath("/admin/premium", "layout");
  redirect("/admin/premium");
}
