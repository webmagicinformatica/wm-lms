import { redirect } from "next/navigation";

import { OnboardingNudge } from "@/components/onboarding/onboarding-nudge";
import { YouTubePrompt } from "@/components/youtube-prompt";
import { CareerSnapshot } from "@/components/student/dashboard/career-snapshot";
import { AllDoneCard, ContinueCard, CoursesUnavailableCard } from "@/components/student/dashboard/continue-card";
import { DashboardHeader, type PlanBadge } from "@/components/student/dashboard/dashboard-header";
import { GettingStartedCard } from "@/components/student/dashboard/getting-started-card";
import { KeepLearning } from "@/components/student/dashboard/keep-learning";
import { RewardsStrip } from "@/components/student/dashboard/rewards-strip";
import { LiveSessions, SavedLessons } from "@/components/student/dashboard/side-cards";
import { TodayPanel } from "@/components/student/dashboard/today-panel";
import { TracksFallback, TracksSection } from "@/components/student/dashboard/tracks-section";
import { WelcomeCard } from "@/components/student/dashboard/welcome-card";
import { PracticeCard } from "@/components/mock-tests/practice-card";
import { apiFetch } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import type { MockPracticeCard } from "@/lib/mock-tests";
import { rupees, shouldUpsell } from "@/lib/premium-status";
import { DEFAULT_TZ, loadDashboard, StaleSessionError, type DashboardData } from "@/lib/student-dashboard";

async function load(): Promise<DashboardData> {
  try {
    return await loadDashboard();
  } catch (err) {
    // The session token no longer names a real account: treat it like a
    // signed-out visitor.
    if (err instanceof StaleSessionError) redirect("/login");
    throw err;
  }
}

function untilDate(iso: string | null) {
  if (!iso) return null;
  const date = new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: DEFAULT_TZ });
  return `until ${date}`;
}

export default async function StudentDashboard() {
  const session = await requireRole("ADMIN", "STUDENT");
  const [data, readiness] = await Promise.all([
    load(),
    // "Get certified": the latest readiness score, or a pack to start with.
    apiFetch<{ card: MockPracticeCard | null; has_result: boolean }>("/api/student/mock-readiness").catch(() => null),
  ]);
  const { me, summaries, activity, leaderboard, recommendations, premium } = data;

  const active = (summaries ?? []).filter((s) => s.status === "ACTIVE");
  const inProgress = active.filter((s) => s.percent < 100);
  const completedCount = summaries ? (activity?.courses_completed ?? active.length - inProgress.length) : null;
  const resume = inProgress[0];
  const closestToDone = [...inProgress].sort((a, b) => b.percent - a.percent)[0];
  const myRank = leaderboard
    ? (leaderboard.entries.find((e) => e.user_id === session.userId) ?? leaderboard.me)
    : null;

  const timeZone = activity?.timezone ?? DEFAULT_TZ;
  const firstName = me.name.trim().split(/\s+/)[0] || me.name;
  const isNewLearner = summaries !== null && active.length === 0;
  const subtitle = !summaries
    ? "Here's your learning at a glance."
    : isNewLearner
      ? "Welcome! Pick a first step below to get going."
      : activity && activity.streak_days > 0
        ? activity.studied_today
          ? `You're on a ${activity.streak_days}-day streak. Nice work today.`
          : `You're on a ${activity.streak_days}-day streak. One more lesson today keeps it going.`
        : "Here's where you left off.";

  // Plan state and the one upgrade prompt. Admins count as active, so they
  // never see a prompt; neither do Premium learners.
  const upsell = shouldUpsell(premium);
  const plan: PlanBadge =
    premium?.enabled && premium.active && !premium.is_admin
      ? { kind: "premium", detail: untilDate(premium.active_until) }
      : upsell
        ? { kind: "free" }
        : null;
  const careerMode = data.premiumEnabled && premium?.active ? "premium" : data.premiumEnabled && upsell ? "locked" : null;

  const career = careerMode ? (
    <CareerSnapshot
      mode={careerMode}
      matches={data.jobMatches}
      applications={data.applications}
      interviews={data.interviews}
      price={premium ? rupees(premium.monthly_price) : null}
    />
  ) : null;
  // Seconds after sign-up, courses and tracks come first; the locked career
  // card waits until after them.
  const careerLast = isNewLearner && careerMode === "locked";
  // The Welcome card already shows the top 2 recommendations.
  const laterRecs = (recommendations ?? []).slice(2);

  const hero =
    summaries === null ? (
      <CoursesUnavailableCard />
    ) : resume ? (
      <ContinueCard course={resume} upNext={data.upNext} otherInProgress={inProgress.length - 1} />
    ) : isNewLearner ? (
      <WelcomeCard firstName={firstName} recommendations={recommendations ?? []} />
    ) : (
      <AllDoneCard recommendation={recommendations?.[0]} />
    );

  const bottomCards = [
    data.bookmarks ? <SavedLessons key="saved" bookmarks={data.bookmarks} /> : null,
    data.liveTraining && data.events ? <LiveSessions key="live" events={data.events} timeZone={timeZone} /> : null,
    <YouTubePrompt
      key="yt"
      from="dashboard"
      variant="card"
      text="New lessons, labs and exam tips every week on the free WebMagic YouTube channel."
    />,
  ].filter(Boolean);

  return (
    <main className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:gap-8 lg:p-8">
      {/* The Getting started card already asks a new member to finish setup. */}
      {data.premiumEnabled && !(careerMode === "premium" && data.gettingStarted?.show) && <OnboardingNudge />}
      <DashboardHeader firstName={firstName} timeZone={timeZone} subtitle={subtitle} plan={plan} />

      {careerMode === "premium" && data.gettingStarted?.show && <GettingStartedCard data={data.gettingStarted} />}

      {/* Phone order: Continue, Today, Career snapshot, tracks, courses, rewards.
          The Today column keeps 19rem so the week dots never overlap near 1024px. */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(19rem,1fr)] lg:gap-6">
        {hero}
        <TodayPanel
          activity={activity}
          points={myRank ? myRank.points : leaderboard ? 0 : null}
          inProgress={summaries ? inProgress.length : null}
          completed={completedCount}
          isNewLearner={isNewLearner}
        />
      </div>

      {!careerLast && career}

      {readiness?.card && <PracticeCard card={readiness.card} variant="dashboard" signedIn />}

      {data.tracks ? <TracksSection tracks={data.tracks} /> : <TracksFallback />}

      {summaries && (!isNewLearner || laterRecs.length > 0) && (
        <KeepLearning
          inProgress={inProgress.slice(1)}
          recommendations={isNewLearner ? laterRecs : recommendations}
          allCompleted={active.length > 0}
        />
      )}

      {careerLast && career}

      <RewardsStrip
        activity={activity}
        milestones={data.milestones}
        achievements={data.achievements}
        leaderboard={leaderboard}
        userId={session.userId}
        closest={closestToDone}
        referrals={data.referrals}
      />

      <div className={`grid min-w-0 gap-4 md:grid-cols-2 ${bottomCards.length >= 3 ? "xl:grid-cols-3" : ""}`}>
        {bottomCards}
      </div>
    </main>
  );
}
