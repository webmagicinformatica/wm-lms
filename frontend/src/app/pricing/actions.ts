"use server";

import { apiFetch } from "@/lib/api-client";
import { Subscription, SubscriptionCheckoutResponse, SubscriptionPlan } from "@/lib/types";

export async function getMySubscriptionAction(): Promise<Subscription | null> {
  return apiFetch<Subscription | null>("/api/subscriptions/me");
}

export async function createSubscriptionCheckoutAction(
  plan: SubscriptionPlan,
): Promise<SubscriptionCheckoutResponse> {
  return apiFetch<SubscriptionCheckoutResponse>("/api/subscriptions", {
    method: "POST",
    body: JSON.stringify({ plan }),
  });
}

export async function verifySubscriptionAction(
  subscriptionId: string,
  razorpaySubscriptionId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
): Promise<Subscription> {
  return apiFetch<Subscription>(`/api/subscriptions/${subscriptionId}/verify`, {
    method: "POST",
    body: JSON.stringify({
      razorpay_subscription_id: razorpaySubscriptionId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    }),
  });
}

export async function cancelSubscriptionAction(subscriptionId: string): Promise<Subscription> {
  return apiFetch<Subscription>(`/api/subscriptions/${subscriptionId}/cancel`, {
    method: "POST",
  });
}

export async function startTrialAction(): Promise<Subscription> {
  return apiFetch<Subscription>("/api/subscriptions/trial", { method: "POST" });
}
