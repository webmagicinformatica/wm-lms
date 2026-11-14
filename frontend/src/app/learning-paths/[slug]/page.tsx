import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch, apiFetchOrNotFound } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { Leaderboard, LearningPathCatalogDetail, MilestoneStudent } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import { formatDuration } from "@/lib/format";
import { CourseBanner } from "@/components/course-banner";
import { CategoryBadge } from "@/components/ui/category-badge";
import { TagChips } from "@/components/ui/tag-chips";
import { ToolBadges } from "@/components/ui/tool-badges";
import { ProgressRing } from "@/components/ui/progress-ring";
import { PathTabs } from "@/components/learning-path/path-tabs";
import { CopyLinkButton } from "@/components/learning-path/copy-link-button";
import { TalkToAdvisorCard } from "@/components/talk-to-advisor-card";
import {
  ChevronRightIcon,
  CheckCircleIcon,
  ClockIcon,
  LayersIcon,
  RouteIcon,
  TrophyIcon,
} from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";
import { effectivePrice, getSiteFeatures } from "@/lib/site-features";
import { ComingSoonBadge } from "@/components/coming-soon-badge";

type CourseProgress = { status: "complete" | "in_progress" | "not_started"; percent: number };

function courseProgress(completedLessonCount: number | null, lessonCount: number): CourseProgress | null {
  if (completedLessonCount === null) return null;
  if (lessonCount === 0 || completedLessonCount === 0) return { status: "not_started", percent: 0 };
  if (completedLessonCount >= lessonCount) return { status: "complete", percent: 100 };
  return { status: "in_progress", percent: Math.round((completedLessonCount / lessonCount) * 100) };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const path = await apiFetchOrNotFound<LearningPathCatalogDetail>(`/api/catalog/learning-paths/${slug}`);
  return pageMetadata({
    title: path.title,
    description: path.description,
    path: `/learning-paths/${slug}`,
    image: path.thumbnail_url,
  });
}

export default async function LearningPathDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const features = await getSiteFeatures();
  const { slug } = await params;
  const [path, session] = await Promise.all([
    apiFetchOrNotFound<LearningPathCatalogDetail>(`/api/catalog/learning-paths/${slug}`),
    getOptionalSession(),
  ]);

  const canSeeGamification = session !== null && (session.role === "STUDENT" || session.role === "ADMIN");
  const [milestones, leaderboard] = canSeeGamification
    ? await Promise.all([
        apiFetch<MilestoneStudent[]>("/api/student/milestones"),
        apiFetch<Leaderboard>("/api/leaderboard?window=all_time"),
      ])
    : [[] as MilestoneStudent[], null as Leaderboard | null];
  const pathMilestones = milestones.filter(
    (m) => m.trigger_type === "LEARNING_PATH_COMPLETED" && (m.learning_path_id === path.id || m.learning_path_id === null),
  );

  // Coming-soon courses are listed in order but don't count toward totals,
  // progress or "start here" -- they can't be taken yet.
  const available = path.courses.filter((c) => !c.coming_soon);
  const comingSoonCount = path.courses.length - available.length;
  const totalLessons = available.reduce((sum, c) => sum + c.lesson_count, 0);
  const totalDurationSeconds = available.reduce((sum, c) => sum + c.total_duration_seconds, 0);
  const duration = formatDuration(totalDurationSeconds);

  const progressByCourse = new Map(
    available.map((c) => [c.id, courseProgress(c.completed_lesson_count, c.lesson_count)]),
  );
  const hasProgress = session !== null && available.length > 0;
  const completedLessons = available.reduce((sum, c) => sum + (c.completed_lesson_count ?? 0), 0);
  const overallPercent = hasProgress && totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const completedCourses = [...progressByCourse.values()].filter((p) => p?.status === "complete").length;
  const inProgressCourses = [...progressByCourse.values()].filter((p) => p?.status === "in_progress").length;
  const notStartedCourses = available.length - completedCourses - inProgressCourses;
  const isCareerTrack = path.kind === "CAREER_TRACK";
  const noun = isCareerTrack ? "track" : "path";
  const gradient = isCareerTrack ? "from-amber-500 to-orange-600" : "from-fuchsia-500 to-purple-600";

  const overviewPanel =
    path.courses.length === 0 ? (
      <p className="text-sm text-muted">No published courses in this {noun} yet.</p>
    ) : (
      <ol className="flex flex-col">
        {path.courses.map((course, index) => {
          const progress = progressByCourse.get(course.id);
          const courseDuration = formatDuration(course.total_duration_seconds);
          const isLast = index === path.courses.length - 1;
          return (
            <li key={course.id} className="flex gap-4">
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    progress?.status === "complete"
                      ? "bg-emerald-500 text-white"
                      : progress?.status === "in_progress"
                        ? "bg-accent text-accent-foreground"
                        : "border-2 border-border bg-surface text-muted"
                  }`}
                >
                  {progress?.status === "complete" ? <CheckCircleIcon className="h-4 w-4" /> : index + 1}
                </span>
                {!isLast && <span className="w-px flex-1 bg-border" />}
              </div>
              <Link
                href={`/courses/${course.slug}`}
                className="group mb-4 flex flex-1 flex-col gap-3 rounded-xl border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-lg sm:flex-row sm:items-center"
              >
                <CourseBanner
                  thumbnailUrl={course.thumbnail_url}
                  alt={course.title}
                  className="h-14 w-20 shrink-0 rounded-md"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground group-hover:text-accent">
                      {course.title}
                    </span>
                    {course.coming_soon && <ComingSoonBadge />}
                    {progress?.status === "complete" && (
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600">
                        Complete
                      </span>
                    )}
                    {progress?.status === "in_progress" && (
                      <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                        In Progress
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted">by {course.instructor_name}</span>
                  {!course.coming_soon && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    {courseDuration && (
                      <span className="flex items-center gap-1">
                        <ClockIcon className="h-3.5 w-3.5" />
                        {courseDuration}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <LayersIcon className="h-3.5 w-3.5" />
                      {course.lesson_count} {course.lesson_count === 1 ? "lesson" : "lessons"}
                    </span>
                  </div>
                  )}
                  {progress && progress.status !== "not_started" && (
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1.5 w-32 max-w-full overflow-hidden rounded-full bg-background">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-emerald-600">{progress.percent}%</span>
                    </div>
                  )}
                </div>
                {!course.coming_soon && (
                  <span className="shrink-0 text-sm font-semibold text-foreground">
                    {effectivePrice(course.price, features) === 0 ? "Free" : formatMoney(course.price, course.currency)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    );

  const curriculumPanel =
    path.courses.length === 0 ? (
      <p className="text-sm text-muted">No published courses in this {noun} yet.</p>
    ) : (
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th className="py-2 pl-4 pr-3 font-semibold text-foreground">Course</th>
              <th className="py-2 pr-3 font-semibold text-foreground">Lessons</th>
              <th className="py-2 pr-3 font-semibold text-foreground">Duration</th>
              <th className="py-2 pr-4 font-semibold text-foreground">Status</th>
            </tr>
          </thead>
          <tbody>
            {path.courses.map((course, index) => {
              const progress = progressByCourse.get(course.id);
              const courseDuration = formatDuration(course.total_duration_seconds);
              return (
                <tr key={course.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="py-2.5 pl-4 pr-3">
                    <Link href={`/courses/${course.slug}`} className="flex items-center gap-2.5 font-medium text-foreground hover:text-accent">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-background text-xs font-semibold text-muted">
                        {index + 1}
                      </span>
                      {course.title}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-3 text-muted">{course.coming_soon ? "—" : course.lesson_count}</td>
                  <td className="py-2.5 pr-3 text-muted">{course.coming_soon ? "—" : (courseDuration ?? "—")}</td>
                  <td className="py-2.5 pr-4">
                    {course.coming_soon ? (
                      <ComingSoonBadge />
                    ) : progress?.status === "complete" ? (
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-600">
                        Complete
                      </span>
                    ) : progress?.status === "in_progress" ? (
                      <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                        {progress.percent}% done
                      </span>
                    ) : (
                      <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted">
                        Not started
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );

  const milestonesPanel = !canSeeGamification ? (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 text-center shadow-sm">
      <p className="text-sm text-muted">Log in to see milestones for this {noun}.</p>
      <Link
        href="/login"
        className="mx-auto w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
      >
        Log in
      </Link>
    </div>
  ) : pathMilestones.length === 0 ? (
    <p className="text-sm text-muted">No milestones are set up for this {noun} yet.</p>
  ) : (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {pathMilestones.map((milestone) => (
          <li
            key={milestone.id}
            className={`flex flex-col gap-3 rounded-xl border border-border bg-surface p-5 ${
              milestone.earned ? "" : "opacity-60"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-col gap-1">
                <h3 className="truncate text-base font-semibold text-foreground">{milestone.title}</h3>
                {milestone.description && <p className="text-xs text-muted">{milestone.description}</p>}
                <p className="text-xs font-medium text-accent">
                  {milestone.earned
                    ? `Earned ${milestone.earned_at ? new Date(milestone.earned_at).toLocaleDateString() : ""}`
                    : `Earn ${milestone.points} points`}
                </p>
              </div>
              {milestone.icon_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={milestone.icon_url}
                  alt=""
                  className={`h-10 w-10 shrink-0 object-contain ${milestone.earned ? "" : "grayscale"}`}
                />
              ) : (
                <TrophyIcon className={`h-8 w-8 shrink-0 ${milestone.earned ? "text-accent" : "text-muted"}`} />
              )}
            </div>
            {!milestone.earned && (
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-background">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${overallPercent}%` }} />
                </div>
                <span className="text-xs font-medium text-muted">
                  {completedCourses}/{available.length} courses
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Link href="/student/milestones" className="w-fit text-sm text-accent underline hover:text-accent-hover">
        View all milestones
      </Link>
    </div>
  );

  const leaderboardPanel = !canSeeGamification ? (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 text-center shadow-sm">
      <p className="text-sm text-muted">Log in to see the leaderboard.</p>
      <Link
        href="/login"
        className="mx-auto w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
      >
        Log in
      </Link>
    </div>
  ) : !leaderboard || leaderboard.entries.length === 0 ? (
    <p className="text-sm text-muted">No points earned yet. Complete a course or quiz to get on the board.</p>
  ) : (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">Ranked by points earned site-wide from milestones and achievements.</p>
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border">
        {leaderboard.entries.slice(0, 10).map((entry) => {
          const isMe = session !== null && entry.user_id === session.userId;
          return (
            <li
              key={entry.user_id}
              className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${isMe ? "bg-accent/10" : "bg-surface"}`}
            >
              <div className="flex items-center gap-3">
                <span className="flex w-8 shrink-0 items-center justify-center text-center font-semibold text-muted">
                  {entry.rank <= 3 ? (
                    <TrophyIcon
                      className={`h-5 w-5 ${
                        entry.rank === 1 ? "text-yellow-500" : entry.rank === 2 ? "text-slate-400" : "text-amber-700"
                      }`}
                    />
                  ) : (
                    `#${entry.rank}`
                  )}
                </span>
                <span className={`font-medium ${isMe ? "text-accent" : "text-foreground"}`}>
                  {entry.name}
                  {isMe && " (you)"}
                </span>
              </div>
              <span className="font-semibold text-accent">{entry.points} pts</span>
            </li>
          );
        })}
      </ul>
      {!leaderboard.entries.some((e) => session !== null && e.user_id === session.userId) && leaderboard.me && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
          <span className="font-medium text-accent">Your rank: #{leaderboard.me.rank}</span>
          <span className="font-semibold text-accent">{leaderboard.me.points} pts</span>
        </div>
      )}
      <Link href="/student/leaderboard" className="w-fit text-sm text-accent underline hover:text-accent-hover">
        View full leaderboard
      </Link>
    </div>
  );

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-7xl px-6 py-10">
        <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <Link href="/learning-paths" className="hover:text-foreground">
            Learning Paths
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-foreground">{path.title}</span>
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-10">
            <div className="flex flex-col gap-6 sm:flex-row">
              {path.thumbnail_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={path.thumbnail_url}
                  alt={path.title}
                  className="h-40 w-full shrink-0 rounded-2xl object-cover sm:w-56"
                />
              ) : (
                <div
                  className={`flex h-40 w-full shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br sm:w-56 ${gradient}`}
                >
                  <RouteIcon className="h-12 w-12 text-white/70" />
                </div>
              )}

              <div className="flex flex-1 flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-fit rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
                    {isCareerTrack ? "Career Track" : "Learning Path"}
                  </span>
                  <CategoryBadge category={path.category} />
                </div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{path.title}</h1>
                {path.description && (
                  <div
                    className="prose prose-sm max-w-2xl text-muted"
                    dangerouslySetInnerHTML={{ __html: path.description }}
                  />
                )}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
                  <span className="flex items-center gap-1.5">
                    <RouteIcon className="h-4 w-4" />
                    {available.length} {available.length === 1 ? "course" : "courses"}
                    {comingSoonCount > 0 && ` + ${comingSoonCount} coming soon`}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <LayersIcon className="h-4 w-4" />
                    {totalLessons} {totalLessons === 1 ? "lesson" : "lessons"}
                  </span>
                  {duration && (
                    <span className="flex items-center gap-1.5">
                      <ClockIcon className="h-4 w-4" />
                      {duration}
                    </span>
                  )}
                </div>
                <TagChips tags={path.tags} />
                {available.length > 0 && (
                  <Link
                    href={`/courses/${available[0].slug}`}
                    className="mt-1 w-fit rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
                  >
                    Start {isCareerTrack ? "Career Track" : "Learning Path"}
                  </Link>
                )}
              </div>
            </div>

            <PathTabs
              overview={overviewPanel}
              curriculum={curriculumPanel}
              milestones={milestonesPanel}
              leaderboard={leaderboardPanel}
            />
          </div>

          <aside className="flex flex-col gap-6">
            {hasProgress ? (
              <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-foreground">Your Progress</h2>
                <div className="flex items-center gap-4">
                  <ProgressRing percent={overallPercent} />
                  <div className="flex flex-1 flex-col gap-1.5 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                      <span className="text-muted">Completed</span>
                      <span className="ml-auto font-semibold text-foreground">{completedCourses}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                      <span className="text-muted">In Progress</span>
                      <span className="ml-auto font-semibold text-foreground">{inProgressCourses}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-border" />
                      <span className="text-muted">Not Started</span>
                      <span className="ml-auto font-semibold text-foreground">{notStartedCourses}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              available.length > 0 && (
                <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 text-center shadow-sm">
                  <p className="text-sm text-muted">Log in to track your progress through this {noun}.</p>
                  <Link
                    href="/login"
                    className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
                  >
                    Log in
                  </Link>
                </div>
              )
            )}

            {(path.tools.length > 0 || path.certs.length > 0) && (
              <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
                {path.tools.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-foreground">Tools you&apos;ll learn</span>
                    <ToolBadges tools={path.tools} />
                  </div>
                )}
                {path.certs.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-semibold text-foreground">Prepares you for</span>
                    <ToolBadges tools={path.certs} />
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-foreground">
                Share this {isCareerTrack ? "Track" : "Path"}
              </h2>
              <p className="text-xs text-muted">Invite your team to learn together.</p>
              <div className="flex items-center gap-2 rounded-md border border-dashed border-border px-3 py-2">
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted">
                  webmagic.io/learning-paths/{path.slug}
                </span>
                <CopyLinkButton path={`/learning-paths/${path.slug}`} />
              </div>
            </div>

            <TalkToAdvisorCard />
          </aside>
        </div>
      </div>
    </main>
  );
}
