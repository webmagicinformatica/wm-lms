import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNull } from "@/lib/api-client";
import { getPremiumStatus, shouldUpsell } from "@/lib/premium-status";
import { getSiteFeatures } from "@/lib/site-features";
import { getMySubscription, isSubscriptionActive, PLAN_LABELS } from "@/lib/subscription";
import { getEnrollmentSummaries, getMe, getMyBookmarkCount } from "@/lib/student";
import { StudentProfile, Subscription } from "@/lib/types";
import {
  StudentSidebar,
  StudentSidebarCounts,
  StudentSidebarUser,
} from "@/components/student/student-sidebar";
import { DashboardShell } from "@/components/dashboard-shell";

// Login-walled student area -- no SEO value.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

function value<T>(result: PromiseSettledResult<T>): T | undefined {
  return result.status === "fulfilled" ? result.value : undefined;
}

function planDetail(subscription: Subscription): string | null {
  if (!subscription.current_period_end) return null;
  const date = new Date(subscription.current_period_end).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
  return subscription.cancelled_at ? `ends ${date}` : `renews ${date}`;
}

function passDetail(activeUntil: string | null): string | null {
  if (!activeUntil) return null;
  const date = new Date(activeUntil).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
  return `until ${date}`;
}

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  // The phone-number gate itself is enforced site-wide in proxy.ts (redirects
  // to /complete-profile before any page renders), so this layout only needs
  // the role check.
  await requireRole("ADMIN", "STUDENT");

  // Sidebar extras (user card, counts) are best-effort: any failing call just
  // leaves its bit out rather than breaking every student page. The summary
  // read is per-request cached and reused by the dashboard; bookmarks use the
  // count-only endpoint.
  const [me, subscription, features, summaries, bookmarks, profile, premium] = await Promise.allSettled([
    getMe(),
    getMySubscription(),
    getSiteFeatures(),
    getEnrollmentSummaries(),
    getMyBookmarkCount(),
    apiFetchOrNull<StudentProfile>("/api/student/profile"),
    getPremiumStatus(),
  ]);

  const meValue = value(me);
  const sub = value(subscription) ?? null;
  const activeSub = sub && isSubscriptionActive(sub) ? sub : null;
  const isAdmin = meValue?.role === "ADMIN";
  // Premium status is the source of truth for the plan line. A Premium pass is
  // a one-off 30/365-day purchase stored as an ACTIVE subscription, so it is
  // shown as "until <date>" (never "renews"). Learners who lack Premium while
  // it is on are on the free plan, whatever legacy subscription they hold, so
  // the sidebar agrees with the header pill, profile menu and dashboard Career snapshot.
  const premiumStatus = value(premium) ?? null;
  const premiumPass = !isAdmin && premiumStatus?.active ? premiumStatus : null;
  const freePlan = !isAdmin && shouldUpsell(premiumStatus);
  const legacySub = !premiumPass && !freePlan ? activeSub : null;
  const user: StudentSidebarUser | null = meValue
    ? {
        name: meValue.name,
        avatarUrl: value(profile)?.avatar_url ?? null,
        planLabel: premiumPass
          ? "Premium plan"
          : legacySub
            ? `${PLAN_LABELS[legacySub.plan] ?? legacySub.plan} plan`
            : null,
        planDetail: premiumPass
          ? passDetail(premiumPass.active_until)
          : legacySub
            ? planDetail(legacySub)
            : null,
        freePlan,
      }
    : null;

  const summaryRows = value(summaries);
  const counts: StudentSidebarCounts = {
    courses: summaryRows?.filter((s) => s.status === "ACTIVE").length,
    bookmarks: value(bookmarks)?.count,
  };

  return (
    <DashboardShell label="Dashboard menu" sidebar={
      <StudentSidebar
        user={user}
        counts={counts}
        liveTraining={value(features)?.live_training_enabled ?? false}
        premium={value(features)?.premium_enabled ?? false}
        isPremiumMember={Boolean(premiumStatus?.active)}
      />
    }>
      {children}
    </DashboardShell>
  );
}
