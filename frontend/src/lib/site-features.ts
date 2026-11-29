import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { SiteFeatures } from "@/lib/types";

/**
 * Admin on/off switches (Admin > Site features), fetched once per request.
 * The backend enforces the same switches on its endpoints; this is what lets
 * pages hide links, cards and wording for a switched-off area.
 *
 * If the call fails the site falls back to "everything on, normal prices",
 * i.e. how it behaved before the switches existed.
 */
export const getSiteFeatures = cache(async (): Promise<SiteFeatures> => {
  try {
    return await apiFetch<SiteFeatures>("/api/public/site-features");
  } catch {
    return {
      id: "",
      live_training_enabled: true,
      subscriptions_enabled: true,
      all_courses_free: false,
      lesson_discussions_enabled: true,
      ai_assistant_enabled: false,
      premium_enabled: false,
      premium_monthly_price: "399",
      premium_yearly_price: "1999",
    };
  }
});

/** For pages that belong entirely to a switchable area: 404 when it's off. */
export async function requireLiveTraining() {
  if (!(await getSiteFeatures()).live_training_enabled) notFound();
}

export async function requireSubscriptions() {
  if (!(await getSiteFeatures()).subscriptions_enabled) notFound();
}

/** Course price as shown to visitors: 0 while "All courses free" is on. */
export function effectivePrice(price: string | number, features: SiteFeatures): number {
  return features.all_courses_free ? 0 : Number(price);
}

/**
 * Site paths that belong to a switched-off area. Admin-managed menus and
 * footer links pointing at them are dropped rather than leading to a 404.
 */
export function hiddenPathPrefixes(features: SiteFeatures): string[] {
  const prefixes: string[] = [];
  if (!features.live_training_enabled) prefixes.push("/talk-to-advisor", "/events", "/classrooms");
  if (!features.subscriptions_enabled) prefixes.push("/pricing");
  return prefixes;
}

export function isHiddenHref(href: string | null | undefined, hidden: string[]): boolean {
  if (!href || !href.startsWith("/")) return false;
  const path = href.split(/[?#]/)[0];
  return hidden.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}
