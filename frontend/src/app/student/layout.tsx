import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNull } from "@/lib/api-client";
import { getSiteFeatures } from "@/lib/site-features";
import { getMySubscription, isSubscriptionActive, PLAN_LABELS } from "@/lib/subscription";
import { getEnrollmentSummaries, getMe, getMyBookmarks } from "@/lib/student";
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

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  // The phone-number gate itself is enforced site-wide in proxy.ts (redirects
  // to /complete-profile before any page renders), so this layout only needs
  // the role check.
  await requireRole("ADMIN", "STUDENT");

  // Sidebar extras (user card, counts) are best-effort: any failing call just
  // leaves its bit out rather than breaking every student page. The summary
  // and bookmark reads are per-request cached and reused by the dashboard.
  const [me, subscription, features, summaries, bookmarks, profile] = await Promise.allSettled([
    getMe(),
    getMySubscription(),
    getSiteFeatures(),
    getEnrollmentSummaries(),
    getMyBookmarks(),
    apiFetchOrNull<StudentProfile>("/api/student/profile"),
  ]);

  const meValue = value(me);
  const sub = value(subscription) ?? null;
  const activeSub = sub && isSubscriptionActive(sub) ? sub : null;
  const user: StudentSidebarUser | null = meValue
    ? {
        name: meValue.name,
        avatarUrl: value(profile)?.avatar_url ?? null,
        planLabel: activeSub ? `${PLAN_LABELS[activeSub.plan] ?? activeSub.plan} plan` : null,
        planDetail: activeSub ? planDetail(activeSub) : null,
      }
    : null;

  const summaryRows = value(summaries);
  const bookmarkRows = value(bookmarks);
  const counts: StudentSidebarCounts = {
    courses: summaryRows?.filter((s) => s.status === "ACTIVE").length,
    bookmarks: bookmarkRows?.length,
  };

  return (
    <DashboardShell label="Dashboard menu" sidebar={
      <StudentSidebar
        user={user}
        counts={counts}
        liveTraining={value(features)?.live_training_enabled ?? false}
      />
    }>
      {children}
    </DashboardShell>
  );
}
