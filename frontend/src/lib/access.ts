import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";

export const hasPremiumAccess = cache(async (): Promise<boolean> => {
  const { has_premium_access } = await apiFetch<{ has_premium_access: boolean }>(
    "/api/me/premium-access",
  );
  return has_premium_access;
});

/**
 * Single choke point mirroring requireRole(): every Premium-gated page calls
 * this one helper. When subscription tiers/perks change later, only this
 * function (and its backend counterpart, has_premium_access in
 * app/core/access.py) need to change -- nothing else re-implements the check.
 */
export async function requirePremiumAccess() {
  const session = await requireRole("ADMIN", "STUDENT");
  if (session.role === "ADMIN") return session;
  if (!(await hasPremiumAccess())) {
    redirect("/jobs/locked");
  }
  return session;
}

/**
 * Per-feature plan gate (mirrors has_plan_feature/PLAN_FEATURES in
 * app/core/access.py) -- unlike hasPremiumAccess (a fixed "is this user on
 * the Premium tier" check), this respects whichever plan(s) an admin has
 * actually toggled a given feature on for via /admin/subscriptions, so a
 * page never has to assume which tier unlocks it.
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
