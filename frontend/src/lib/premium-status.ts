import "server-only";

import { cache } from "react";

import { visitorFetch } from "@/lib/public-fetch";

/** `GET /api/premium` (backend routes/premium.py). Works signed in or out. */
export type PremiumStatus = {
  enabled: boolean;
  monthly_price: string;
  yearly_price: string;
  active: boolean;
  active_until: string | null;
  is_admin: boolean;
  onboarding_done: boolean;
  onboarding_completed: boolean;
  /** Finished onboarding before the P4-01 fields: the one-time "Complete your profile" card. */
  onboarding_extras_needed?: boolean;
  name: string;
  features: string[];
  /** Monthly auto-pay can be offered: Premium on and Razorpay set up (P7). */
  autopay_available?: boolean;
  /** The visitor's auto-pay while it has a mandate or paid time left. */
  autopay?: AutopayStatus | null;
  /** Published courses Premium opens (Phase 9a). */
  course_count?: number;
};

/** `state`: active (renews), pending / halted (a payment failed),
 * cancelled / completed (no more payments; Premium runs to `paid_until`). */
export type AutopayStatus = {
  state: "active" | "pending" | "halted" | "cancelled" | "completed";
  amount: string;
  currency: string;
  paid_until: string | null;
  next_charge_at: string | null;
};

/**
 * The one place the frontend learns whether Premium is on for the site and
 * whether the current visitor has it. Fetched once per request. Every
 * upgrade prompt is shown only when `enabled && !active`.
 */
export const getPremiumStatus = cache(async (): Promise<PremiumStatus | null> => {
  try {
    return await visitorFetch<PremiumStatus>("/api/premium");
  } catch {
    return null;
  }
});

/** True when an upgrade prompt should be shown to this visitor. */
export function shouldUpsell(status: PremiumStatus | null): boolean {
  return Boolean(status?.enabled && !status.active);
}

/** "₹499" from "499.00", "₹2,999" from "2999.00" (Indian digit grouping). */
export function rupees(price: string | number | undefined): string {
  const n = Number(price ?? 0);
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: Number.isInteger(n) ? 0 : 2, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })}`;
}

/**
 * The one way Premium's price is written (SR-02): "₹499/month" while monthly
 * auto-pay is offered, "₹499 / 30 days" when only the 30-day pass is sold.
 */
export function premiumPrice(premium: Pick<PremiumStatus, "monthly_price" | "autopay_available">): string {
  return premium.autopay_available === false
    ? `${rupees(premium.monthly_price)} / 30 days`
    : `${rupees(premium.monthly_price)}/month`;
}
