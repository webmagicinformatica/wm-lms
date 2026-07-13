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
