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

/** "₹399" from "399.00". */
export function rupees(price: string | number | undefined): string {
  const n = Number(price ?? 0);
  return `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;
}
