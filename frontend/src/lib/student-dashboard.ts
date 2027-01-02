import "server-only";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { CareerMatches } from "@/lib/career";
import type { Applications, InterviewListItem } from "@/lib/career-tools";
import { getPremiumStatus, type PremiumStatus } from "@/lib/premium-status";
import { getSiteFeatures } from "@/lib/site-features";
import { getEnrollmentSummaries, getMe, getMyBookmarks } from "@/lib/student";
import type { StudentTracks } from "@/lib/student-tracks";
import type {
  AchievementStudent,
  BookmarkedLesson,
  CourseRecommendation,
  Event,
  Leaderboard,
  MilestoneStudent,
  StudentDashboardActivity,
  StudentEnrollmentSummary,
  UpNextLesson,
  User,
} from "@/lib/types";

/** The referral numbers the dashboard's Refer a friend cell uses. */
export type DashboardReferrals = {
  signups: number;
  credits_available: number;
  next_credit_in: number;
  per_credit: number;
};

// Fallback when the activity call fails; matches the backend's default.
export const DEFAULT_TZ = "Asia/Kolkata";

/** `GET /api/premium/getting-started` (backend routes/premium.py). */
export type GettingStartedStep = { key: string; label: string; hint: string; href: string; done: boolean };
export type GettingStarted = { show: boolean; steps: GettingStartedStep[] };

export type DashboardData = {
  me: User;
  liveTraining: boolean;
  premiumEnabled: boolean;
  premium: PremiumStatus | null;
  /** null = the call failed (the card shows a fallback); [] = genuinely none. */
  summaries: StudentEnrollmentSummary[] | null;
  activity: StudentDashboardActivity | null;
  leaderboard: Leaderboard | null;
  recommendations: CourseRecommendation[] | null;
  events: Event[] | null;
  bookmarks: BookmarkedLesson[] | null;
  milestones: MilestoneStudent[] | null;
  achievements: AchievementStudent[] | null;
  tracks: StudentTracks | null;
  jobMatches: CareerMatches | null;
  /** Premium learners only (the endpoints answer 402 otherwise). */
  applications: Applications | null;
  interviews: InterviewListItem[] | null;
  referrals: DashboardReferrals | null;
  /** Premium members' first-steps checklist (null when hidden or failed). */
  gettingStarted: GettingStarted | null;
  /** The lesson Resume opens, then what follows it. */
  upNext: UpNextLesson[] | null;
};

function settled<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

/** Thrown when the session token no longer names a real account. */
export class StaleSessionError extends Error {}

/**
 * Every read the dashboard needs, in parallel. Only "who am I" is required:
 * any other failing call just hides (or softens) its own card.
 */
export async function loadDashboard(): Promise<DashboardData> {
  const [features, premium] = await Promise.all([getSiteFeatures(), getPremiumStatus()]);
  const premiumEnabled = Boolean(features.premium_enabled);
  // Applications and interviews are Premium tools: skip the round trip for
  // learners who'd only get a 402 back.
  const careerTools = premiumEnabled && Boolean(premium?.active);

  const [
    meResult,
    summariesResult,
    activityResult,
    leaderboardResult,
    recommendationsResult,
    eventsResult,
    bookmarksResult,
    milestonesResult,
    achievementsResult,
    tracksResult,
    jobsResult,
    applicationsResult,
    interviewsResult,
    referralsResult,
    gettingStartedResult,
  ] = await Promise.allSettled([
    getMe(),
    getEnrollmentSummaries(),
    apiFetch<StudentDashboardActivity>("/api/student/dashboard/activity"),
    apiFetch<Leaderboard>("/api/leaderboard?window=all_time"),
    apiFetch<CourseRecommendation[]>("/api/student/recommendations?limit=4"),
    features.live_training_enabled ? apiFetch<Event[]>("/api/events") : Promise.resolve(null),
    getMyBookmarks(),
    apiFetch<MilestoneStudent[]>("/api/student/milestones"),
    apiFetch<AchievementStudent[]>("/api/student/achievements"),
    apiFetch<StudentTracks>("/api/student/tracks"),
    premiumEnabled ? apiFetch<CareerMatches>("/api/career/matches?limit=1") : Promise.resolve(null),
    careerTools ? apiFetch<Applications>("/api/applications") : Promise.resolve(null),
    careerTools
      ? apiFetch<{ items: InterviewListItem[] }>("/api/interviews").then((r) => r.items)
      : Promise.resolve(null),
    apiFetch<DashboardReferrals>("/api/student/referrals"),
    careerTools && !premium?.is_admin
      ? apiFetch<GettingStarted>("/api/premium/getting-started")
      : Promise.resolve(null),
  ]);

  // requireRole only verifies the access_token cookie's signature/expiry
  // locally -- it can't know if the user it names still exists. A 401 here
  // means the token no longer resolves to a real account.
  if (meResult.status === "rejected") {
    const err = meResult.reason;
    if (err instanceof ApiError && err.status === 401) throw new StaleSessionError();
    throw err;
  }

  const summaries = settled(summariesResult);
  // Summaries come most-recently-studied first, so the first unfinished one
  // is "where you left off".
  const resume = summaries?.find((s) => s.status === "ACTIVE" && !s.coming_soon && s.percent < 100);
  const upNext = resume
    ? await apiFetch<UpNextLesson[]>(`/api/student/courses/${resume.course_id}/up-next?limit=3`).catch(() => null)
    : null;

  return {
    me: meResult.value,
    liveTraining: Boolean(features.live_training_enabled),
    premiumEnabled,
    premium,
    summaries,
    activity: settled(activityResult),
    leaderboard: settled(leaderboardResult),
    recommendations: settled(recommendationsResult),
    events: settled(eventsResult),
    bookmarks: settled(bookmarksResult),
    milestones: settled(milestonesResult),
    achievements: settled(achievementsResult),
    tracks: settled(tracksResult),
    jobMatches: settled(jobsResult),
    applications: settled(applicationsResult),
    interviews: settled(interviewsResult),
    referrals: settled(referralsResult),
    gettingStarted: settled(gettingStartedResult),
    upNext,
  };
}
