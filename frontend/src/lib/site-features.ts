import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";

import { getOptionalSession } from "@/lib/dal";
import { publicFetch } from "@/lib/public-fetch";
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
    return await publicFetch<SiteFeatures>("/api/public/site-features");
  } catch {
    return {
      id: "",
      live_training_enabled: true,
      subscriptions_enabled: true,
      all_courses_free: false,
      lesson_discussions_enabled: true,
      ai_assistant_enabled: false,
      premium_enabled: false,
      courses_visible: true,
      signups_enabled: true,
      emails_enabled: true,
    };
  }
});

/** For pages that belong entirely to a switchable area: 404 when it's off. */
export async function requireLiveTraining() {
  if (!(await getSiteFeatures()).live_training_enabled) notFound();
}

/** P6-22: catalog pages (courses, paths, tracks, certifications) 404 while
 * courses are hidden, except for admins. Course pages themselves are gated by
 * the API (enrolled learners still open theirs). */
export async function requireCoursesVisible() {
  if ((await getSiteFeatures()).courses_visible) return;
  const session = await getOptionalSession();
  if (session?.role !== "ADMIN") notFound();
}

/** P6-26: Mock tests, Jobs and Premium pages while the store is closed
 * ("Show courses…" off): only admins and current Premium members (who keep
 * what they paid for) get in; everyone else gets a 404. */
export async function requireStoreOpenOrMember() {
  if ((await getSiteFeatures()).courses_visible) return;
  const session = await getOptionalSession();
  if (session?.role === "ADMIN") return;
  if (session) {
    const { getPremiumStatus } = await import("@/lib/premium-status");
    if ((await getPremiumStatus())?.active) return;
  }
  notFound();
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
  // P6-22 / P6-26: everything that's sold goes when the store is closed.
  if (!features.courses_visible)
    prefixes.push("/courses", "/learning-paths", "/career-tracks", "/certifications", "/mock-tests", "/jobs", "/premium");
  return prefixes;
}

export function isHiddenHref(href: string | null | undefined, hidden: string[]): boolean {
  if (!href || !href.startsWith("/")) return false;
  const path = href.split(/[?#]/)[0];
  return hidden.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}
