import Link from "next/link";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { OnboardingNudge } from "@/components/onboarding/onboarding-nudge";
import { apiFetch, ApiError } from "@/lib/api-client";
import { formatCompactDuration } from "@/lib/format";
import { getSiteFeatures } from "@/lib/site-features";
import type { CareerMatches } from "@/lib/career";
import { JobMatchCard } from "@/components/career/job-match-card";
import { YouTubePrompt } from "@/components/youtube-prompt";
import { DismissibleNudge } from "@/components/premium/dismissible-nudge";
import { UpgradeNudge } from "@/components/premium/upgrade-nudge";
import { getPremiumStatus, rupees, shouldUpsell } from "@/lib/premium-status";
import { continueHref, getEnrollmentSummaries, getMe, getMyBookmarks, lessonHref } from "@/lib/student";
import {
  AchievementStudent,
  ActivityDay,
  BookmarkedLesson,
  CourseRecommendation,
  Event,
  Leaderboard,
  MilestoneStudent,
  StudentDashboardActivity,
  StudentEnrollmentSummary,
  UpNextLesson,
} from "@/lib/types";
import { CourseBanner } from "@/components/course-banner";
import {
  BookOpenIcon,
  CheckCircleIcon,
  PlayCircleIcon,
  SearchIcon,
  TrophyIcon,
} from "@/components/ui/icons";

// Fallback when the activity call fails; matches the backend's default.
const DEFAULT_TZ = "Asia/Kolkata";

const CARD = "rounded-2xl border border-border bg-surface";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
// Underlined (not accent-coloured) link text: the light theme's accent is
// too pale for 4.5:1 text contrast on white, so accent is only the underline.
const TEXT_LINK = `rounded-sm text-sm font-semibold text-foreground underline decoration-accent decoration-2 underline-offset-4 hover:decoration-foreground ${FOCUS}`;
const BTN_PRIMARY = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover ${FOCUS}`;
const BTN_GHOST = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-5 text-sm font-semibold text-foreground transition-colors hover:bg-background ${FOCUS}`;

function settled<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

function greeting(timeZone: string) {
  const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone }));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function plural(n: number, word: string, pluralWord = `${word}s`) {
  return `${n.toLocaleString("en-IN")} ${n === 1 ? word : pluralWord}`;
}

function lessonKind(lesson: UpNextLesson) {
  const kind = lesson.type === "VIDEO" ? "Video" : "Reading";
  const length = lesson.duration_seconds ? formatCompactDuration(lesson.duration_seconds) : null;
  return length ? `${kind} · ${length}` : kind;
}

function ProgressBar({ percent, label }: { percent: number; label: string }) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-full bg-border"
    >
      <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
    </div>
  );
}

function SectionHeading({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {href && linkLabel && (
        <Link href={href} className={TEXT_LINK}>
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

// --- Hero -------------------------------------------------------------------

function ResumeHero({
  course,
  upNext,
}: {
  course: StudentEnrollmentSummary;
  upNext: UpNextLesson[] | null;
}) {
  // up-next[0] is the lesson "Resume" opens; the rest are what follows it.
  const current = upNext?.[0];
  const following = upNext?.slice(1) ?? [];
  return (
    <section aria-labelledby="resume-heading" className={`${CARD} grid overflow-hidden md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]`}>
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">Resume where you left off</span>
        <div className="flex items-center gap-4">
          <CourseBanner
            thumbnailUrl={course.thumbnail_url}
            seed={course.slug}
            alt=""
            sizes="96px"
            className="h-20 w-20 shrink-0 overflow-hidden rounded-xl sm:h-22 sm:w-22"
          />
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="resume-heading" className="text-lg font-semibold leading-snug text-foreground sm:text-xl">
              {course.title}
            </h2>
            {course.next_lesson_title && (
              <p className="text-sm text-muted">
                {current
                  ? `Section ${current.section_number} · Lesson ${current.lesson_number} — `
                  : course.next_section_title
                    ? `${course.next_section_title} — `
                    : "Next: "}
                {course.next_lesson_title}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ProgressBar percent={course.percent} label={`${course.title} progress`} />
          <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{Math.round(course.percent)}%</span>
        </div>
        <p className="-mt-2 text-xs text-muted">
          {course.completed_count} of {plural(course.lesson_count, "lesson")} complete
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link href={continueHref(course)} className={BTN_PRIMARY}>
            <PlayCircleIcon className="h-4 w-4" />
            {course.completed_count > 0 ? "Resume lesson" : "Start course"}
          </Link>
          <Link href={`/courses/${course.slug}`} className={BTN_GHOST}>
            Course outline
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border bg-background/60 p-5 sm:p-6 md:border-t-0 md:border-l">
        <h3 className="text-sm font-semibold text-muted">Up next in this course</h3>
        {following.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {following.map((lesson) => (
              <li key={lesson.lesson_id}>
                <Link
                  href={lessonHref(course.slug, lesson.lesson_id)}
                  className={`flex min-h-11 items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2 text-foreground transition-colors hover:border-accent ${FOCUS}`}
                >
                  <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg bg-background px-1 text-xs font-semibold tabular-nums text-muted">
                    {lesson.section_number}.{lesson.lesson_number}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">{lesson.title}</span>
                  <span className="hidden shrink-0 text-xs text-muted sm:inline">{lessonKind(lesson)}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">
            {upNext === null ? "Couldn't load the next lessons right now." : "That's the last lesson in this course."}
          </p>
        )}
      </div>
    </section>
  );
}

function EmptyHero({ hasCourses }: { hasCourses: boolean }) {
  return (
    <section aria-labelledby="resume-heading" className={`${CARD} flex flex-col items-start gap-3 p-6`}>
      <h2 id="resume-heading" className="text-lg font-semibold text-foreground">
        {hasCourses ? "You've finished every course you're enrolled in" : "Start your first course"}
      </h2>
      <p className="text-sm text-muted">
        {hasCourses
          ? "Nice work. Pick something new to keep your streak going."
          : "You're not enrolled in any courses yet. Browse the catalog to get started."}
      </p>
      <Link href="/courses" className={BTN_PRIMARY}>
        Browse courses
      </Link>
    </section>
  );
}

// --- Stats ------------------------------------------------------------------

function dayLabel(day: ActivityDay) {
  // Dates are plain calendar days (YYYY-MM-DD); read them as UTC so the
  // server's own zone can't shift them by a day.
  const date = new Date(`${day.date}T00:00:00Z`);
  return {
    short: date.toLocaleDateString("en-US", { weekday: "narrow", timeZone: "UTC" }),
    long: date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }),
  };
}

function StreakCard({ activity }: { activity: StudentDashboardActivity }) {
  return (
    <div className={`${CARD} flex flex-col gap-2.5 p-4 sm:p-5`}>
      <span className="text-sm text-muted">Weekly streak</span>
      <strong className="text-2xl font-bold text-foreground">{plural(activity.streak_days, "day")}</strong>
      <ol aria-label="Lessons completed each day this week" className="flex gap-1.5">
        {activity.week.map((day) => {
          const { short, long } = dayLabel(day);
          const done = day.lessons_completed > 0;
          const isToday = day.date === activity.today;
          const future = day.date > activity.today;
          return (
            <li key={day.date} className="flex flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className={`block h-5 w-5 rounded-md sm:h-6 sm:w-6 ${
                  done ? "bg-accent" : future ? "border border-dashed border-border" : "bg-border"
                } ${isToday ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface" : ""}`}
              />
              <span aria-hidden="true" className={`text-[11px] ${isToday ? "font-semibold text-foreground" : "text-muted"}`}>
                {short}
              </span>
              <span className="sr-only">
                {long}
                {isToday ? " (today)" : ""}: {future ? "upcoming" : plural(day.lessons_completed, "lesson")}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ActivityCard({ activity }: { activity: StudentDashboardActivity }) {
  const diff = activity.lessons_this_week - activity.lessons_last_week;
  return (
    <div className={`${CARD} flex flex-col gap-1.5 p-4 sm:p-5`}>
      <span className="text-sm text-muted">Learning activity this week</span>
      <strong className="text-2xl font-bold text-foreground">{plural(activity.lessons_this_week, "lesson")}</strong>
      <span className="text-sm text-muted">
        {diff === 0
          ? `Same as last week`
          : `${diff > 0 ? "+" : "−"}${Math.abs(diff)} vs last week (${activity.lessons_last_week})`}
      </span>
    </div>
  );
}

function CoursesCard({
  inProgress,
  completed,
  certificates,
}: {
  inProgress: number;
  completed: number;
  certificates: number | null;
}) {
  return (
    <div className={`${CARD} flex flex-col gap-1.5 p-4 sm:p-5`}>
      <span className="text-sm text-muted">Courses</span>
      <strong className="text-2xl font-bold text-foreground">
        {inProgress} <span className="text-base font-medium text-muted">in progress</span>
      </strong>
      <span className="text-sm text-muted">
        {completed} completed
        {certificates !== null && (
          <>
            {" · "}
            <Link href="/student/certificates" className={TEXT_LINK}>
              {plural(certificates, "certificate")}
            </Link>
          </>
        )}
      </span>
    </div>
  );
}

function LeaderboardCard({ leaderboard, userId }: { leaderboard: Leaderboard; userId: string }) {
  const me = leaderboard.entries.find((entry) => entry.user_id === userId) ?? leaderboard.me;
  const above = me ? leaderboard.entries.find((entry) => entry.rank === me.rank - 1) : undefined;
  return (
    <div className={`${CARD} flex flex-col gap-1.5 p-4 sm:p-5`}>
      <span className="text-sm text-muted">Leaderboard</span>
      {me ? (
        <>
          <strong className="text-2xl font-bold text-foreground">
            #{me.rank} <span className="text-base font-medium text-muted">· {plural(me.points, "pt")}</span>
          </strong>
          <Link href="/student/leaderboard" className={`${TEXT_LINK} w-fit`}>
            {me.rank === 1
              ? "You're top of the board"
              : above
                ? `${plural(above.points - me.points + 1, "pt")} to pass #${above.rank}`
                : "See the full board"}
          </Link>
        </>
      ) : (
        <>
          <strong className="text-2xl font-bold text-foreground">Unranked</strong>
          <Link href="/student/leaderboard" className={`${TEXT_LINK} w-fit`}>
            Earn points to join the board
          </Link>
        </>
      )}
    </div>
  );
}

// --- Course grids -----------------------------------------------------------

function InProgressCard({ course }: { course: StudentEnrollmentSummary }) {
  return (
    <li>
      <Link
        href={continueHref(course)}
        className={`group flex h-full flex-col overflow-hidden ${CARD} transition-colors hover:border-accent ${FOCUS}`}
      >
        <CourseBanner
          thumbnailUrl={course.thumbnail_url}
          seed={course.slug}
          alt=""
          sizes="(min-width: 1024px) 20vw, (min-width: 640px) 45vw, 100vw"
          className="relative h-28 w-full shrink-0"
        />
        <div className="flex flex-1 flex-col gap-2.5 p-4">
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-foreground">{course.title}</h3>
          <span className="line-clamp-1 text-xs text-muted">
            {course.next_lesson_title
              ? `${course.completed_count > 0 ? "Next" : "Start"}: ${course.next_lesson_title}`
              : "All lessons complete"}
          </span>
          <div className="mt-auto flex items-center gap-2.5">
            <ProgressBar percent={course.percent} label={`${course.title} progress`} />
            <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">
              {Math.round(course.percent)}%
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}

function RecommendationCard({ rec }: { rec: CourseRecommendation }) {
  return (
    <li>
      <Link
        href={`/courses/${rec.slug}`}
        className={`flex h-full flex-col gap-1.5 ${CARD} p-4 transition-colors hover:border-accent ${FOCUS}`}
      >
        <span className="text-xs font-semibold text-muted">{rec.reason}</span>
        <h3 className="text-[15px] font-semibold leading-snug text-foreground">{rec.title}</h3>
        <span className="text-xs text-muted">
          {plural(rec.lesson_count, "lesson")}
          {rec.category_name ? ` · ${rec.category_name}` : ""}
        </span>
      </Link>
    </li>
  );
}

// --- Right rail -------------------------------------------------------------

function LiveSessionsCard({ events, timeZone }: { events: Event[]; timeZone: string }) {
  return (
    <section aria-labelledby="live-heading" className={`${CARD} flex flex-col gap-3 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="live-heading" className="text-base font-semibold text-foreground">
          Upcoming live sessions
        </h2>
        <Link href="/events" className={TEXT_LINK}>
          All sessions
        </Link>
      </div>
      {events.length === 0 ? (
        <p className="text-sm text-muted">No live sessions scheduled right now.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {events.map((event) => {
            const start = new Date(event.starts_at);
            const mon = start.toLocaleDateString("en-IN", { month: "short", timeZone }).toUpperCase();
            const day = start.toLocaleDateString("en-IN", { day: "numeric", timeZone });
            const when = start.toLocaleString("en-IN", {
              weekday: "short",
              hour: "numeric",
              minute: "2-digit",
              timeZone,
              timeZoneName: "short",
            });
            return (
              <li key={event.id} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex w-12 shrink-0 flex-col items-center rounded-xl border border-border bg-background py-1.5"
                >
                  <span className="text-[11px] font-semibold text-muted">{mon}</span>
                  <span className="text-lg font-bold leading-tight text-foreground">{day}</span>
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <Link href={`/events/${event.id}`} className={`rounded-sm text-sm font-semibold text-foreground hover:underline ${FOCUS}`}>
                    {event.title}
                  </Link>
                  <time dateTime={event.starts_at} className="text-xs text-muted">
                    {when}
                  </time>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function MilestoneCard({
  activity,
  milestones,
  closest,
}: {
  activity: StudentDashboardActivity | null;
  milestones: MilestoneStudent[] | null;
  closest: StudentEnrollmentSummary | undefined;
}) {
  const next = activity?.next_milestone ?? null;
  const earned = milestones?.filter((m) => m.earned).length ?? null;
  if (!next && !milestones?.length) return null;
  return (
    <section aria-labelledby="milestone-heading" className={`${CARD} flex flex-col gap-3 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="milestone-heading" className="text-base font-semibold text-foreground">
          {next ? "Next milestone" : "Milestones"}
        </h2>
        <Link href="/student/milestones" className={TEXT_LINK}>
          View all
        </Link>
      </div>
      {next && (
        <div className="flex items-center gap-3">
          {next.icon_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={next.icon_url} alt="" className="h-11 w-11 shrink-0 rounded-xl object-contain" />
          ) : (
            <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-foreground">
              <TrophyIcon className="h-5 w-5" />
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <strong className="text-sm font-semibold text-foreground">{next.title}</strong>
            <ProgressBar percent={(next.current / next.threshold) * 100} label={`${next.title} progress`} />
            <span className="text-xs text-muted">
              {next.current} of{" "}
              {next.trigger_type === "COURSES_COMPLETED"
                ? `${plural(next.threshold, "course")} completed`
                : `${plural(next.threshold, "certificate")} earned`}
              {next.trigger_type === "COURSES_COMPLETED" && closest
                ? ` · ${closest.title} is ${Math.round(closest.percent)}% done`
                : ""}
            </span>
          </div>
        </div>
      )}
      {earned !== null && milestones && milestones.length > 0 && (
        <p className="text-xs text-muted">
          {earned} of {plural(milestones.length, "milestone")} earned
        </p>
      )}
    </section>
  );
}

function BadgesCard({
  milestones,
  achievements,
}: {
  milestones: MilestoneStudent[] | null;
  achievements: AchievementStudent[] | null;
}) {
  if (!milestones && !achievements) return null;
  const badges = [
    ...(milestones ?? []).filter((m) => m.earned),
    ...(achievements ?? []).filter((a) => a.earned),
  ]
    .sort((a, b) => new Date(b.earned_at ?? 0).getTime() - new Date(a.earned_at ?? 0).getTime())
    .slice(0, 4);
  return (
    <section aria-labelledby="badges-heading" className={`${CARD} flex flex-col gap-3 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="badges-heading" className="text-base font-semibold text-foreground">
          Recent badges
        </h2>
        <Link href="/student/achievements" className={TEXT_LINK}>
          Achievements
        </Link>
      </div>
      {badges.length === 0 ? (
        <p className="text-sm text-muted">Complete lessons and quizzes to start earning badges.</p>
      ) : (
        <ul className="grid grid-cols-4 gap-2">
          {badges.map((badge) => (
            <li key={badge.id} className="flex flex-col items-center gap-1.5 text-center">
              {badge.icon_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={badge.icon_url} alt="" className="h-10 w-10 object-contain" />
              ) : (
                <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-foreground">
                  <TrophyIcon className="h-5 w-5" />
                </span>
              )}
              <span className="line-clamp-2 text-[11px] leading-tight text-muted">{badge.title}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function BookmarksCard({ bookmarks }: { bookmarks: BookmarkedLesson[] }) {
  return (
    <section aria-labelledby="bookmarks-heading" className={`${CARD} flex flex-col gap-2 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="bookmarks-heading" className="text-base font-semibold text-foreground">
          Recent bookmarks
        </h2>
        <Link href="/student/bookmarks" className={TEXT_LINK}>
          All
        </Link>
      </div>
      {bookmarks.length === 0 ? (
        <p className="text-sm text-muted">Bookmark a lesson from the player to find it here.</p>
      ) : (
        <ul className="flex flex-col">
          {bookmarks.slice(0, 3).map((bookmark) => (
            <li key={`${bookmark.course_slug}-${bookmark.lesson_id}`} className="border-t border-border first:border-t-0">
              <Link
                href={lessonHref(bookmark.course_slug, bookmark.lesson_id)}
                className={`flex flex-col gap-0.5 rounded-sm py-2.5 ${FOCUS}`}
              >
                <span className="text-sm text-foreground">{bookmark.lesson_title}</span>
                <span className="text-xs text-muted">
                  {bookmark.course_title}
                  {bookmark.section_title ? ` · ${bookmark.section_title}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// --- Page -------------------------------------------------------------------

function JobsCard({ matches, upsell }: { matches: CareerMatches; upsell: boolean }) {
  return (
    <section aria-labelledby="jobs-heading" className={`${CARD} flex flex-col gap-3 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="jobs-heading" className="text-base font-semibold text-foreground">
          Jobs matched to you
        </h2>
        <Link href="/student/career" className={TEXT_LINK}>
          View all
        </Link>
      </div>
      {matches.premium ? (
        matches.matches.length === 0 ? (
          <p className="text-sm text-muted">No open jobs right now.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {matches.matches.slice(0, 3).map((m) => (
              <li key={m.job_id}>
                <JobMatchCard match={m} compact />
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="flex flex-col gap-2 text-sm">
          <p className="text-foreground">
            <strong>{matches.good_matches > 0 ? matches.good_matches : matches.total_jobs}</strong>{" "}
            {matches.good_matches > 0 ? "jobs match your skills" : "open jobs to explore"}
            {matches.best_score > 0 && <span className="text-muted"> (best {matches.best_score}%)</span>}
          </p>
          {/* The free-plan banner above is this page's one upgrade prompt. */}
          {!upsell && (
            <Link href="/premium?from=dashboard-jobs" className={TEXT_LINK}>
              See your matches with Premium →
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

export default async function StudentDashboard() {
  const session = await requireRole("ADMIN", "STUDENT");
  const features = await getSiteFeatures();

  // One failing call only hides its own card; only "who am I" is required.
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
    jobsResult,
    premiumResult,
  ] = await Promise.allSettled([
    getMe(),
    getEnrollmentSummaries(),
    apiFetch<StudentDashboardActivity>("/api/student/dashboard/activity"),
    apiFetch<Leaderboard>("/api/leaderboard?window=all_time"),
    apiFetch<CourseRecommendation[]>("/api/student/recommendations?limit=3"),
    features.live_training_enabled ? apiFetch<Event[]>("/api/events") : Promise.resolve([] as Event[]),
    getMyBookmarks(),
    apiFetch<MilestoneStudent[]>("/api/student/milestones"),
    apiFetch<AchievementStudent[]>("/api/student/achievements"),
    features.premium_enabled ? apiFetch<CareerMatches>("/api/career/matches?limit=3") : Promise.resolve(null),
    getPremiumStatus(),
  ]);
  const jobMatches = jobsResult.status === "fulfilled" ? jobsResult.value : null;

  // requireRole only verifies the access_token cookie's signature/expiry
  // locally -- it can't know if the user it names still exists. A 401 here
  // means the token no longer resolves to a real account (e.g. deleted, or a
  // database restore reassigned ids), so treat it like an invalid session.
  if (meResult.status === "rejected") {
    const err = meResult.reason;
    if (err instanceof ApiError && err.status === 401) redirect("/login");
    throw err;
  }
  const me = meResult.value;
  const summaries = settled(summariesResult);
  const activity = settled(activityResult);
  const leaderboard = settled(leaderboardResult);
  const recommendations = settled(recommendationsResult);
  const events = settled(eventsResult);
  const bookmarks = settled(bookmarksResult);
  const milestones = settled(milestonesResult);
  const achievements = settled(achievementsResult);
  // Free-plan banner: Premium on for the site and this learner lacks it
  // (admins always count as active, so they never see it).
  const premium = settled(premiumResult);
  const showUpgradeBanner = shouldUpsell(premium);
  const jobsPerk =
    jobMatches && !jobMatches.premium && jobMatches.good_matches > 0
      ? `${jobMatches.good_matches} ${jobMatches.good_matches === 1 ? "job matches" : "jobs match"} your skills: see them with your match score`
      : "Jobs matched to your skills, with your match score";

  const active = (summaries ?? []).filter((s) => s.status === "ACTIVE");
  // Summaries come most-recently-studied first, so the first unfinished one
  // is "where you left off".
  const inProgress = active.filter((s) => s.percent < 100);
  const completedCount = activity?.courses_completed ?? active.length - inProgress.length;
  const resume = inProgress[0];
  const upNext = resume
    ? await apiFetch<UpNextLesson[]>(`/api/student/courses/${resume.course_id}/up-next?limit=4`).catch(() => null)
    : null;
  const closestToDone = [...inProgress].sort((a, b) => b.percent - a.percent)[0];

  const timeZone = activity?.timezone ?? DEFAULT_TZ;
  const firstName = me.name.trim().split(/\s+/)[0] || me.name;
  const subtitle = !summaries
    ? "Here's your learning at a glance."
    : active.length === 0
      ? "Find a course to get started."
      : activity && activity.streak_days > 0
        ? activity.studied_today
          ? `You're on a ${activity.streak_days}-day streak. Nice work today.`
          : `You're on a ${activity.streak_days}-day streak. One more lesson today keeps it going.`
        : "Complete a lesson today to start a streak.";

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      {features.premium_enabled && <OnboardingNudge />}
      {showUpgradeBanner && premium && (
        <DismissibleNudge storageKey="dashboard-upgrade-banner-dismissed-at" label="Hide this for 7 days">
          <UpgradeNudge
            title="You're on the free plan"
            text="Premium turns your learning into job offers."
            perks={[
              jobsPerk,
              "CV check and an AI cover letter for every job",
              "AI mock interviews and every certification mock test",
            ]}
            price={`${rupees(premium.monthly_price)} / 30 days`}
            from="dashboard-banner"
          />
        </DismissibleNudge>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
            {greeting(timeZone)}, {firstName}
          </h1>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>
        <form action="/courses" role="search" className="w-full sm:w-80">
          <label
            className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground"
          >
            <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
            <span className="sr-only">Search the course catalog</span>
            <input
              type="search"
              name="q"
              placeholder="Search courses"
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
            />
          </label>
        </form>
      </div>

      {summaries === null ? (
        <section className={`${CARD} p-6 text-sm text-muted`}>
          Your courses couldn&apos;t be loaded right now.{" "}
          <Link href="/student/my-courses" className={TEXT_LINK}>
            Open My Courses
          </Link>
        </section>
      ) : resume ? (
        <ResumeHero course={resume} upNext={upNext} />
      ) : (
        <EmptyHero hasCourses={active.length > 0} />
      )}

      <section aria-label="Your progress" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {activity && <StreakCard activity={activity} />}
        {activity && <ActivityCard activity={activity} />}
        {summaries && (
          <CoursesCard
            inProgress={inProgress.length}
            completed={completedCount}
            certificates={activity?.certificates_earned ?? null}
          />
        )}
        {leaderboard && <LeaderboardCard leaderboard={leaderboard} userId={session.userId} />}
      </section>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_34rem] flex-col gap-8">
          {inProgress.length > 0 && (
            <section aria-labelledby="in-progress-heading" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="in-progress-heading" className="text-lg font-semibold text-foreground">
                  In progress
                </h2>
                <Link href="/student/my-courses" className={TEXT_LINK}>
                  All my courses
                </Link>
              </div>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
                {inProgress.slice(0, 6).map((course) => (
                  <InProgressCard key={course.enrollment_id} course={course} />
                ))}
              </ul>
            </section>
          )}

          {active.length > 0 && inProgress.length === 0 && (
            <section className="flex flex-col gap-3">
              <SectionHeading title="My courses" href="/student/my-courses" linkLabel="All my courses" />
              <p className={`${CARD} flex items-center gap-2 p-4 text-sm text-muted`}>
                <CheckCircleIcon className="h-4 w-4 shrink-0" />
                Every course you&apos;re enrolled in is complete.
              </p>
            </section>
          )}

          {recommendations && recommendations.length > 0 && (
            <section aria-labelledby="recs-heading" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="recs-heading" className="text-lg font-semibold text-foreground">
                  Recommended for you
                </h2>
                <Link href="/courses" className={TEXT_LINK}>
                  Browse catalog
                </Link>
              </div>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
                {recommendations.map((rec) => (
                  <RecommendationCard key={rec.course_id} rec={rec} />
                ))}
              </ul>
            </section>
          )}

          {summaries && active.length === 0 && (!recommendations || recommendations.length === 0) && (
            <p className={`${CARD} flex items-center gap-2 p-4 text-sm text-muted`}>
              <BookOpenIcon className="h-4 w-4 shrink-0" />
              <span>
                <Link href="/courses" className={TEXT_LINK}>
                  Browse courses
                </Link>{" "}
                to find your first one.
              </span>
            </p>
          )}
        </div>

        <aside aria-label="Sessions, milestones and bookmarks" className="flex min-w-0 flex-[1_1_20rem] flex-col gap-4">
          {features.live_training_enabled && events && (
            <LiveSessionsCard events={events.slice(0, 3)} timeZone={timeZone} />
          )}
          {jobMatches && <JobsCard matches={jobMatches} upsell={showUpgradeBanner} />}
          <MilestoneCard activity={activity} milestones={milestones} closest={closestToDone} />
          <BadgesCard milestones={milestones} achievements={achievements} />
          {bookmarks && <BookmarksCard bookmarks={bookmarks} />}
          <YouTubePrompt
            from="dashboard"
            variant="card"
            text="New lessons, labs and exam tips every week on the free WebMagic YouTube channel."
          />
        </aside>
      </div>
    </main>
  );
}
