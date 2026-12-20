import Link from "next/link";

import { CourseBanner } from "@/components/course-banner";
import { BookOpenIcon, CheckCircleIcon, PlayCircleIcon } from "@/components/ui/icons";
import { formatCompactDuration } from "@/lib/format";
import { continueHref, lessonHref } from "@/lib/student";
import type { CourseRecommendation, StudentEnrollmentSummary, UpNextLesson } from "@/lib/types";

import { BTN_GHOST, BTN_PRIMARY, CARD, FOCUS, ProgressRing, SeeAllLink, plural } from "./ui";
import { progressSummary, summaryCounts } from "@/lib/course-items";

function lessonKind(lesson: UpNextLesson) {
  const kind = lesson.type === "VIDEO" ? "Video" : "Reading";
  const length = lesson.duration_seconds ? formatCompactDuration(lesson.duration_seconds) : null;
  return length ? `${kind} · ${length}` : kind;
}

function Glow() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-28 -right-20 h-72 w-72 rounded-full bg-accent/15 blur-3xl dark:bg-accent/10"
    />
  );
}

/** The hero: the one obvious next step. */
export function ContinueCard({
  course,
  upNext,
  otherInProgress,
}: {
  course: StudentEnrollmentSummary;
  upNext: UpNextLesson[] | null;
  otherInProgress: number;
}) {
  // up-next[0] is the lesson Resume opens; the rest are what follows it.
  const current = upNext?.[0];
  const following = upNext?.slice(1, 3) ?? [];
  const started = course.percent > 0;
  return (
    <section aria-labelledby="continue-heading" className={`${CARD} relative flex flex-col overflow-hidden`}>
      <Glow />
      <div className="relative flex flex-1 flex-col justify-between gap-5 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
            {started ? "Continue learning" : "Ready to start"}
          </span>
          {otherInProgress > 0 && (
            <SeeAllLink href="/student/my-courses">+{otherInProgress} in progress</SeeAllLink>
          )}
        </div>

        <div className="flex items-start gap-4 sm:gap-5">
          <CourseBanner
            thumbnailUrl={course.thumbnail_url}
            seed={course.slug}
            alt=""
            sizes="(min-width: 640px) 160px, 72px"
            className="relative h-18 w-18 shrink-0 overflow-hidden rounded-xl ring-1 ring-border sm:h-24 sm:w-40"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2 id="continue-heading" className="text-lg font-semibold leading-snug tracking-tight text-foreground sm:text-xl">
              {course.title}
            </h2>
            {course.next_lesson_title && (
              <p className="text-sm text-muted">
                <span className="font-medium text-foreground">
                  {current
                    ? `Section ${current.section_number} · Lesson ${current.lesson_number}`
                    : course.next_section_title ?? "Next lesson"}
                </span>
                {" — "}
                {course.next_lesson_title}
              </p>
            )}
            {current && <span className="text-xs text-muted">{lessonKind(current)}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-[min(100%,18rem)] flex-1 items-center gap-3">
            <ProgressRing percent={course.percent} size={56} stroke={5} label={`${course.title} progress`} />
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-foreground">
                {course.percent >= 100 ? "Complete" : `${Math.round(course.percent)}% complete`}
              </span>
              <span className="text-xs text-muted">
                {/* Lessons, labs and quizzes (P10-26). */}
                {progressSummary(summaryCounts(course).done, summaryCounts(course).total) ||
                  `${course.completed_count} of ${plural(course.lesson_count, "lesson")} done`}
              </span>
            </div>
          </div>
          <div className="flex w-full flex-col gap-2.5 min-[420px]:w-auto min-[420px]:flex-row [&>a]:whitespace-nowrap">
            <Link href={continueHref(course)} className={`${BTN_PRIMARY} px-6`}>
              <PlayCircleIcon className="h-4 w-4" />
              {!started ? "Start course" : course.next_lesson_id ? "Resume lesson" : "Continue course"}
            </Link>
            <Link href={`/courses/${course.slug}`} className={BTN_GHOST}>
              Course outline
            </Link>
          </div>
        </div>
      </div>

      <div className="relative border-t border-border bg-background/50 px-5 py-4 sm:px-6">
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted">Up next</h3>
        {/* Beside the Today panel (lg+) the hero is narrow: one lesson per row. */}
        {following.length > 0 ? (
          <ol className={`grid gap-2 ${following.length === 2 ? "sm:grid-cols-2 lg:grid-cols-1" : ""}`}>
            {following.map((lesson) => (
              <li key={lesson.lesson_id} className="min-w-0">
                <Link
                  href={lessonHref(course.slug, lesson.lesson_id)}
                  className={`flex min-h-11 items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2 transition-colors hover:border-accent/70 ${FOCUS}`}
                >
                  <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg bg-background px-1 text-xs font-semibold tabular-nums text-muted">
                    {lesson.section_number}.{lesson.lesson_number}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium text-foreground">{lesson.title}</span>
                    <span className="truncate text-xs text-muted">{lessonKind(lesson)}</span>
                  </span>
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

/** Hero when every enrolled course is finished. */
export function AllDoneCard({ recommendation }: { recommendation: CourseRecommendation | undefined }) {
  return (
    <section aria-labelledby="continue-heading" className={`${CARD} relative flex flex-col gap-4 overflow-hidden p-5 sm:p-6`}>
      <Glow />
      <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-success/15 text-success">
        <CheckCircleIcon className="h-6 w-6" />
      </span>
      <div className="relative flex flex-col gap-1">
        <h2 id="continue-heading" className="text-xl font-semibold tracking-tight text-foreground">
          You&apos;ve finished every course you&apos;re enrolled in
        </h2>
        <p className="text-sm text-muted">Nice work. Pick something new to keep your streak going.</p>
      </div>
      <div className="relative flex flex-wrap gap-2.5">
        {recommendation ? (
          <Link href={`/courses/${recommendation.slug}`} className={BTN_PRIMARY}>
            <BookOpenIcon className="h-4 w-4" />
            Try {recommendation.title}
          </Link>
        ) : null}
        <Link href="/courses" className={recommendation ? BTN_GHOST : BTN_PRIMARY}>
          Browse courses
        </Link>
        <Link href="/student/certificates" className={BTN_GHOST}>
          My certificates
        </Link>
      </div>
    </section>
  );
}

/** Hero when the course list couldn't be loaded. */
export function CoursesUnavailableCard() {
  return (
    <section className={`${CARD} flex flex-col items-start gap-3 p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold text-foreground">Your courses couldn&apos;t be loaded right now</h2>
      <p className="text-sm text-muted">Try again in a moment, or open My Courses.</p>
      <Link href="/student/my-courses" className={BTN_GHOST}>
        Open My Courses
      </Link>
    </section>
  );
}
