"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { Subscription } from "@/lib/types";

export async function getMySubscriptionAction(): Promise<Subscription | null> {
  return apiFetch<Subscription | null>("/api/subscriptions/me");
}

export async function cancelSubscriptionAction(subscriptionId: string): Promise<void> {
  await apiFetch<Subscription>(`/api/subscriptions/${subscriptionId}/cancel`, {
    method: "POST",
  });
  revalidatePath("/pricing");
  revalidatePath("/student");
  revalidatePath("/student/profile");
}

export async function startTrialAction(): Promise<Subscription> {
  return apiFetch<Subscription>("/api/subscriptions/trial", { method: "POST" });
}
