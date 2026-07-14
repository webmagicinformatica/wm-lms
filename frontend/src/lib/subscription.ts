import "server-only";

import { cache } from "react";

import { apiFetch } from "@/lib/api-client";
import { Subscription } from "@/lib/types";

export const PLAN_LABELS: Record<string, string> = {
  TRIAL: "Trial",
  STANDARD: "Standard",
  PREMIUM: "Premium",
};

export const getMySubscription = cache(async (): Promise<Subscription | null> => {
  return apiFetch<Subscription | null>("/api/subscriptions/me");
});

// Mirrors the backend's not_expired_clause + ACTIVE/CREATED check (see
// app/core/access.py's get_live_subscription) -- CREATED means a Razorpay
// checkout was started but never actually paid/authorized (0 payment
// attempts on Razorpay's side). This is only "live" in the narrow sense of
// "blocks starting a second checkout" -- use this for that, and nothing
// else. It is NOT the same as isSubscriptionActive below; showing this as
// "you're on the X plan" to the user would be showing them a plan they
// never actually paid for.
// Deliberately typed as a plain boolean, not a `subscription is Subscription`
// type predicate: TS's aliased control-flow narrowing treats a predicate
// covering the whole non-null union as exhaustive, so negating this one
// alongside isSubscriptionActive's predicate elsewhere would let TS
// "prove" subscription is null when it's merely non-active (e.g. HALTED) --
// producing a bogus `never` type error at callsites that check both.
export function isSubscriptionPending(subscription: Subscription | null): boolean {
  if (!subscription) return false;
  if (subscription.status !== "ACTIVE" && subscription.status !== "CREATED") return false;
  if (subscription.current_period_end && new Date(subscription.current_period_end).getTime() <= Date.now()) {
    return false;
  }
  return true;
}

// Strictly "currently paying for and entitled to this plan" -- ACTIVE only,
// not expired. Use this (not isSubscriptionPending) for anything that
// displays the plan name back to the user (badges, "you're on X" banners)
// or that implies they already have access.
export function isSubscriptionActive(subscription: Subscription | null): boolean {
  if (!subscription) return false;
  if (subscription.status !== "ACTIVE") return false;
  if (subscription.current_period_end && new Date(subscription.current_period_end).getTime() <= Date.now()) {
    return false;
  }
  return true;
}
