import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";

/**
 * NOT "is Premium". Whether the old monthly PREMIUM plan's perks (CV upload on
 * the profile, the 1:1 "Ask instructor" booking prompt) are open to this
 * user: staff always, everyone while old subscriptions are switched off,
 * otherwise a live ACTIVE PREMIUM subscription -- a Premium Career pass is
 * such a row, so pass holders qualify too. Backend:
 * has_old_plan_premium_perks in app/core/access.py.
 *
 * "Is this visitor Premium" (admin, or a live Premium Career pass) comes from
 * getPremiumStatus().active in lib/premium-status.ts, backed by
 * app/services/premium.py -- the one rule.
 */
export const hasOldPlanPremiumPerks = cache(async (): Promise<boolean> => {
  const { old_plan_premium_perks } = await apiFetch<{ old_plan_premium_perks: boolean }>("/api/me/old-plan-perks");
  return old_plan_premium_perks;
});

/**
 * Per-feature plan gate (mirrors has_plan_feature/PLAN_FEATURES in
 * app/core/access.py) -- this respects whichever plan(s) an admin has
 * actually toggled a given feature on for via /admin/subscriptions, so a
 * page never has to assume which tier unlocks it. A Premium Career pass is a
 * PREMIUM subscription, so pass holders get the PREMIUM plan's flags.
 */
export const getMyPlanFeatures = cache(async (): Promise<Record<string, boolean>> => {
  return apiFetch<Record<string, boolean>>("/api/me/plan-features");
});

export async function hasPlanFeature(key: string): Promise<boolean> {
  const features = await getMyPlanFeatures();
  return features[key] === true;
}

/** Single choke point for feature-gated pages: Depends(requirePlanFeature("job_board", "/jobs/locked")). */
export async function requirePlanFeature(key: string, lockedPath: string) {
  const session = await requireRole("ADMIN", "STUDENT");
  if (session.role === "ADMIN") return session;
  if (!(await hasPlanFeature(key))) {
    redirect(lockedPath);
  }
  return session;
}
