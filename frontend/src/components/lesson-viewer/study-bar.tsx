import Link from "next/link";

import { CurriculumItem, curriculumItemHref } from "@/lib/curriculum";
import { CourseCatalogDetail } from "@/lib/types";
import { ChevronLeftIcon, ChevronRightIcon, CloudIcon } from "@/components/ui/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { KeyboardNav } from "@/components/lesson-viewer/keyboard-nav";
import { loginHref } from "@/lib/next-path";

/** Lesson-based progress for the study bar. `completed` is only ever true
 * for a signed-in student, so anonymous visitors get 0 and the bar hides it. */
export function courseProgress(course: CourseCatalogDetail) {
  const lessons = course.sections.flatMap((s) => s.lessons);
  const done = lessons.filter((l) => l.completed).length;
  return {
    done,
    total: lessons.length,
    percent: lessons.length > 0 ? Math.round((done / lessons.length) * 100) : 0,
  };
}

/** Slim top bar for lesson/lab/quiz pages, replacing the site header there:
 * logo, back to the course, course title, progress, theme toggle. */
export function StudyBar({
  slug,
  course,
  showProgress,
  isStudent,
  signedIn,
}: {
  slug: string;
  course: CourseCatalogDetail;
  showProgress: boolean;
  isStudent: boolean;
  signedIn: boolean;
}) {
  const progress = courseProgress(course);
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4 lg:px-6">
        <Link href="/" aria-label="WebMagic Informatica home" className="shrink-0 text-accent">
          <CloudIcon className="h-7 w-7" />
        </Link>
        <span className="h-6 w-px shrink-0 bg-border" />
        <Link
          href={`/courses/${slug}`}
          className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-foreground hover:text-accent"
        >
          <ChevronLeftIcon className="h-4 w-4 shrink-0 text-muted" />
          <span className="truncate">{course.title}</span>
        </Link>

        <div className="ml-auto flex shrink-0 items-center gap-3">
          {showProgress && progress.total > 0 && (
            <div className="flex items-center gap-2" title={`${progress.done} of ${progress.total} lessons done`}>
              <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-border sm:block">
                <div className="h-full rounded-full bg-success" style={{ width: `${progress.percent}%` }} />
              </div>
              <span className="text-xs font-medium text-muted">
                <span className="text-foreground">{progress.percent}%</span>
                <span className="hidden sm:inline"> complete</span>
              </span>
            </div>
          )}
          <ThemeToggle />
          {!signedIn && (
            <Link
              href={loginHref(`/courses/${slug}`)}
              className="rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              Log in
            </Link>
          )}
          {isStudent && (
            <Link
              href="/student/my-courses"
              className="hidden rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-accent hover:text-accent sm:block"
            >
              My Learning
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

/** Previous / Next links with a small label above the item title. `next`
 * can be replaced (lesson pages put "Complete & continue" there). */
export function ItemNav({
  slug,
  prev,
  next,
  nextSlot,
  keyboard = true,
}: {
  slug: string;
  prev: CurriculumItem | null;
  next: CurriculumItem | null;
  nextSlot?: React.ReactNode;
  /** Off on quiz pages, where arrow keys belong to the answer options. */
  keyboard?: boolean;
}) {
  return (
    <>
      {keyboard && <KeyboardNav
        prevHref={prev ? curriculumItemHref(slug, prev) : null}
        nextHref={next ? curriculumItemHref(slug, next) : null}
      />}
      <div className="flex items-stretch justify-between gap-3">
        {prev ? (
          <Link
            href={curriculumItemHref(slug, prev)}
            aria-label={`Previous: ${prev.title}`}
            className="group flex min-w-0 items-center gap-3 rounded-lg border border-border px-3 py-2 transition-colors hover:bg-surface sm:px-4"
          >
            <ChevronLeftIcon className="h-4 w-4 shrink-0 text-muted group-hover:text-foreground" />
            <span className="flex min-w-0 flex-col">
              <span className="text-xs text-muted">Previous</span>
              <span className="hidden max-w-[16rem] truncate text-sm font-medium text-foreground sm:block">
                {prev.title}
              </span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {keyboard && (
          <span className="hidden items-center gap-1.5 self-center text-xs text-muted 2xl:flex">
            <kbd aria-label="Left arrow" className="flex h-5 w-5 items-center justify-center rounded border border-border">
              <ChevronLeftIcon className="h-3 w-3" />
            </kbd>
            <kbd aria-label="Right arrow" className="flex h-5 w-5 items-center justify-center rounded border border-border">
              <ChevronRightIcon className="h-3 w-3" />
            </kbd>
            <span>previous / next</span>
          </span>
        )}
        {nextSlot ??
          (next ? (
            <Link
              href={curriculumItemHref(slug, next)}
              aria-label={`Next: ${next.title}`}
              className="group flex min-w-0 items-center gap-3 rounded-lg bg-accent px-3 py-2 text-accent-foreground transition-colors hover:bg-accent-hover sm:px-4"
            >
              <span className="flex min-w-0 flex-col text-right">
                <span className="text-xs opacity-80">Next</span>
                <span className="hidden max-w-[16rem] truncate text-sm font-semibold sm:block">{next.title}</span>
              </span>
              <ChevronRightIcon className="h-4 w-4 shrink-0" />
            </Link>
          ) : (
            <Link
              href={`/courses/${slug}`}
              className="flex items-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-surface"
            >
              Back to course
            </Link>
          ))}
      </div>
    </>
  );
}
