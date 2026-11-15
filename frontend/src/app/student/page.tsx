import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch, settledOrNull } from "@/lib/api-client";
import { clampPercent } from "@/lib/format";
import { getMySubscription, isSubscriptionActive, PLAN_LABELS } from "@/lib/subscription";
import {
  AchievementStudent,
  Certificate,
  Leaderboard,
  MilestoneStudent,
  StudentEnrollment,
  User,
} from "@/lib/types";
import { CourseBanner } from "@/components/course-banner";
import {
  BookOpenIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  DownloadIcon,
  StarIcon,
  TrophyIcon,
} from "@/components/ui/icons";

function StatTile({
  icon: Icon,
  value,
  label,
}: {
  icon: (props: { className?: string }) => React.ReactElement;
  value: string | number;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3.5 sm:p-5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent sm:h-11 sm:w-11">
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="text-xl font-bold text-foreground">{value}</span>
        <span className="text-xs text-muted">{label}</span>
      </div>
    </div>
  );
}

// Shown on a tile whose backing API call failed (see settledOrNull).
const UNAVAILABLE = "—";

function LoadFailed({ what }: { what: string }) {
  return (
    <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted">
      Couldn&apos;t load {what} right now. Refresh to try again.
    </p>
  );
}

export default async function StudentDashboard() {
  const session = await requireRole("ADMIN", "STUDENT");

  // allSettled, not all: each tile/section degrades on its own when its call
  // fails. settledOrNull still sends a 401 to /login -- requireRole only
  // verifies the access_token cookie locally, so a token whose user no
  // longer exists (deleted, or a DB restore reassigned ids) surfaces here.
  const results = await Promise.allSettled([
    apiFetch<User>("/api/auth/me"),
    apiFetch<StudentEnrollment[]>("/api/student/enrollments"),
    apiFetch<Certificate[]>("/api/student/certificates"),
    apiFetch<MilestoneStudent[]>("/api/student/milestones"),
    apiFetch<AchievementStudent[]>("/api/student/achievements"),
    apiFetch<Leaderboard>("/api/leaderboard?window=all_time"),
    getMySubscription(),
  ]);
  const me = settledOrNull(results[0], "me");
  const enrollments = settledOrNull(results[1], "enrollments")?.map((e) => ({
    ...e,
    progress: { ...e.progress, percent: clampPercent(e.progress.percent) },
  }));
  const certificates = settledOrNull(results[2], "certificates");
  const milestones = settledOrNull(results[3], "milestones");
  const achievements = settledOrNull(results[4], "achievements");
  const leaderboard = settledOrNull(results[5], "leaderboard");
  const subscription = settledOrNull(results[6], "subscription");

  const active = enrollments?.filter((e) => e.status === "ACTIVE") ?? [];
  const completed = active.filter((e) => e.progress.percent >= 100);
  const inProgress = active
    .filter((e) => e.progress.percent < 100)
    .sort((a, b) => b.progress.percent - a.progress.percent);
  const issuedCertificates = certificates?.filter((c) => c.status === "ISSUED");

  const continueCourse = inProgress[0];
  const upNext = inProgress.slice(1, 4);

  const myEntry = leaderboard
    ? (leaderboard.entries.find((entry) => entry.user_id === session.userId) ?? leaderboard.me)
    : null;

  const earnedBadges = [
    ...(milestones ?? [])
      .filter((m) => m.earned)
      .map((m) => ({ id: m.id, title: m.title, icon_url: m.icon_url, earned_at: m.earned_at })),
    ...(achievements ?? [])
      .filter((a) => a.earned)
      .map((a) => ({ id: a.id, title: a.title, icon_url: a.icon_url, earned_at: a.earned_at })),
  ]
    .sort((a, b) => new Date(b.earned_at ?? 0).getTime() - new Date(a.earned_at ?? 0).getTime())
    .slice(0, 4);
  const badgesFailed = milestones === null && achievements === null;

  const milestonesEarned = milestones?.filter((m) => m.earned).length ?? 0;
  const firstName = me?.name.split(" ")[0];

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold text-foreground">
            Welcome back{firstName ? `, ${firstName}` : ""}! 👋
          </h1>
          {subscription && isSubscriptionActive(subscription) && (
            <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">
              {PLAN_LABELS[subscription.plan] ?? subscription.plan} Plan
            </span>
          )}
        </div>
        <p className="text-sm text-muted">Keep learning, keep growing. You&apos;re doing great!</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <StatTile icon={BookOpenIcon} value={enrollments ? active.length : UNAVAILABLE} label="Courses Enrolled" />
        <StatTile
          icon={CheckCircleIcon}
          value={enrollments ? completed.length : UNAVAILABLE}
          label="Courses Completed"
        />
        <StatTile
          icon={DownloadIcon}
          value={issuedCertificates ? issuedCertificates.length : UNAVAILABLE}
          label="Certificates Earned"
        />
        <StatTile
          icon={StarIcon}
          value={leaderboard ? (myEntry?.points ?? 0) : UNAVAILABLE}
          label="Leaderboard Points"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Continue Learning</h2>
              <Link href="/student/my-courses" className="text-sm font-medium text-accent hover:text-accent-hover">
                View all &rarr;
              </Link>
            </div>

            {!enrollments ? (
              <LoadFailed what="your courses" />
            ) : continueCourse ? (
              <Link
                href={`/courses/${continueCourse.course.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-accent sm:flex-row"
              >
                <CourseBanner
                  thumbnailUrl={continueCourse.course.thumbnail_url}
                  alt={continueCourse.course.title}
                  className="h-40 w-full shrink-0 sm:h-auto sm:w-56"
                />
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <span className="w-fit rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent">
                    In Progress
                  </span>
                  <h3 className="text-lg font-semibold text-foreground group-hover:text-accent">
                    {continueCourse.course.title}
                  </h3>
                  <div className="mt-auto flex flex-col gap-1.5">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${continueCourse.progress.percent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span className="font-medium text-accent">{continueCourse.progress.percent}% complete</span>
                      <span>
                        {continueCourse.progress.completed_lessons} / {continueCourse.course.lesson_count} lessons
                      </span>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-accent group-hover:text-accent-hover">
                    Continue Learning &rarr;
                  </span>
                </div>
              </Link>
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted">
                {active.length === 0 ? (
                  <>
                    You&apos;re not enrolled in any courses yet.{" "}
                    <Link href="/courses" className="text-accent underline hover:text-accent-hover">
                      Browse courses
                    </Link>{" "}
                    to get started.
                  </>
                ) : (
                  "You've completed every course you're enrolled in. Nice work!"
                )}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">My Enrolled Courses</h2>
              <Link href="/student/my-courses" className="text-sm font-medium text-accent hover:text-accent-hover">
                View all &rarr;
              </Link>
            </div>

            {!enrollments ? (
              <LoadFailed what="your courses" />
            ) : active.length === 0 ? (
              <p className="rounded-xl border border-border bg-surface p-5 text-sm text-muted">
                No enrolled courses yet.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
                {active.slice(0, 5).map((enrollment) => (
                  <li key={enrollment.id}>
                    <Link
                      href={`/courses/${enrollment.course.slug}`}
                      className="flex items-center gap-4 p-4 transition-colors hover:bg-background"
                    >
                      <CourseBanner
                        thumbnailUrl={enrollment.course.thumbnail_url}
                        alt={enrollment.course.title}
                        className="h-12 w-16 shrink-0 rounded-md"
                      />
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="truncate text-sm font-medium text-foreground">
                          {enrollment.course.title}
                        </span>
                        <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-background">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${enrollment.progress.percent}%` }}
                          />
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-accent">
                        {enrollment.progress.percent}%
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Up Next</h2>
              <Link href="/student/my-courses" className="text-xs font-medium text-accent hover:text-accent-hover">
                View all
              </Link>
            </div>
            {!enrollments ? (
              <LoadFailed what="your courses" />
            ) : upNext.length === 0 ? (
              <p className="text-sm text-muted">Nothing queued up right now.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {upNext.map((enrollment) => (
                  <li key={enrollment.id}>
                    <Link
                      href={`/courses/${enrollment.course.slug}`}
                      className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <CourseBanner
                        thumbnailUrl={enrollment.course.thumbnail_url}
                        alt={enrollment.course.title}
                        className="h-9 w-9 shrink-0 rounded-md"
                      />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-medium text-foreground">
                          {enrollment.course.title}
                        </span>
                        <span className="text-xs text-muted">{enrollment.progress.percent}% complete</span>
                      </div>
                      <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Achievements</h2>
              <Link href="/student/achievements" className="text-xs font-medium text-accent hover:text-accent-hover">
                View all
              </Link>
            </div>
            {badgesFailed ? (
              <LoadFailed what="your badges" />
            ) : earnedBadges.length === 0 ? (
              <p className="text-sm text-muted">
                Complete lessons and quizzes to start earning badges.
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-3">
                {earnedBadges.map((badge) => (
                  <div key={badge.id} className="flex flex-col items-center gap-1.5 text-center">
                    {badge.icon_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={badge.icon_url} alt="" className="h-10 w-10 object-contain" />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-accent">
                        <TrophyIcon className="h-5 w-5" />
                      </span>
                    )}
                    <span className="line-clamp-2 text-[11px] leading-tight text-muted">{badge.title}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {((milestones && milestones.length > 0) || myEntry) && (
          <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">Milestone Progress</h2>
            {milestones && milestones.length > 0 && (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">
                    {milestonesEarned} of {milestones.length} earned
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.round((milestonesEarned / milestones.length) * 100)}%` }}
                  />
                </div>
              </>
            )}
            {myEntry && (
              <Link
                href="/student/leaderboard"
                className="mt-1 flex items-center justify-between rounded-lg bg-accent/10 px-3 py-2 text-sm"
              >
                <span className="font-medium text-accent">Your rank: #{myEntry.rank}</span>
                <span className="font-semibold text-accent">{myEntry.points} pts</span>
              </Link>
            )}
          </section>
          )}
        </div>
      </div>
    </main>
  );
}
