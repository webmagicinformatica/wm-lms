import Link from "next/link";

import { CurriculumItem, curriculumItemHref, sectionEntries } from "@/lib/curriculum";
import { CourseCatalogDetail } from "@/lib/types";
import type { Role } from "@/lib/session";
import { ThemeToggle } from "@/components/theme-toggle";
import { KeyboardNav } from "@/components/lesson-viewer/keyboard-nav";
import { AskInstructorButton, CourseContentToggle } from "@/components/lesson-viewer/study-bar-controls";
import { loginHref } from "@/lib/next-path";
import { ItemCounts, itemPercent, progressSummary, totalItems } from "@/lib/course-items";

/** Course progress for the study bar: lessons, labs and quizzes all count
 * (P10-25). `completed` is only ever true for a signed-in learner, so
 * anonymous visitors get 0 and the bar hides it. */
export function courseProgress(course: CourseCatalogDetail) {
  // Distinct ids, like the backend: a lesson or quiz linked into two sections counts once.
  const unique = <T extends { id: string }>(items: T[]) => [...new Map(items.map((i) => [i.id, i])).values()];
  const lessons = unique(course.sections.flatMap((s) => s.lessons));
  const quizzes = unique(course.sections.flatMap((s) => s.quizzes));
  const total: ItemCounts = { lessons: lessons.length, labs: course.labs.length, quizzes: quizzes.length };
  const doneCounts: ItemCounts = {
    lessons: lessons.filter((l) => l.completed).length,
    labs: course.labs.filter((l) => l.completed).length,
    quizzes: quizzes.filter((q) => q.completed).length,
  };
  return {
    done: totalItems(doneCounts),
    total: totalItems(total),
    percent: itemPercent(doneCounts, total),
    summary: progressSummary(doneCounts, total),
  };
}

const KIND_LABEL = { lesson: "Lesson", quiz: "Quiz", lab: "Lab" } as const;

/** "Section 4 · Lesson 3 of 6": where the current item sits in its section
 * (lessons, labs and quizzes all count, in curriculum order). */
export function itemPosition(course: CourseCatalogDetail, kind: CurriculumItem["kind"], id: string): string | null {
  for (const [i, section] of course.sections.entries()) {
    const entries = sectionEntries(section, course.labs);
    const index = entries.findIndex((e) => e.kind === kind && e.item.id === id);
    if (index >= 0) return `Section ${i + 1} · ${KIND_LABEL[kind]} ${index + 1} of ${entries.length}`;
  }
  const extra = course.labs.filter((lab) => !lab.section_id).sort((a, b) => a.order - b.order);
  const index = kind === "lab" ? extra.findIndex((lab) => lab.id === id) : -1;
  return index >= 0 ? `Additional labs · Lab ${index + 1} of ${extra.length}` : null;
}

const DASHBOARD: Record<Role, string> = { STUDENT: "/student", INSTRUCTOR: "/instructor", ADMIN: "/admin" };

/** Top bar for lesson/lab/quiz pages, replacing the site header there
 * (LessonPlayer mockup): course content toggle, back to the dashboard,
 * course title with the current position, course progress, "Ask
 * instructor" and the theme toggle. */
export function StudyBar({
  slug,
  course,
  current,
  role,
  askInstructor = null,
}: {
  slug: string;
  course: CourseCatalogDetail;
  current: { kind: CurriculumItem["kind"]; id: string };
  /** Signed-in viewer's role (null when signed out). */
  role: Role | null;
  /** Talk to instructor panel; null hides the button. */
  askInstructor?: React.ReactNode;
}) {
  const progress = courseProgress(course);
  const showProgress = (role === "STUDENT" || role === "ADMIN") && progress.total > 0;
  const position = itemPosition(course, current.kind, current.id);
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface print:hidden">
      <div className="flex h-14 items-center gap-2.5 px-3 sm:gap-3.5 sm:px-4">
        <CourseContentToggle />
        <Link
          href={role ? DASHBOARD[role] : `/courses/${slug}`}
          className="hidden shrink-0 items-center gap-1.5 text-[13px] text-foreground/80 transition-colors hover:text-accent sm:flex"
        >
          ← {role ? "Dashboard" : "Course"}
        </Link>
        <span aria-hidden="true" className="hidden h-[22px] w-px shrink-0 bg-border sm:block" />
        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            href={`/courses/${slug}`}
            className="truncate text-sm font-semibold text-foreground transition-colors hover:text-accent"
          >
            {course.title}
          </Link>
          {position && <span className="truncate text-xs text-muted">{position}</span>}
        </div>
        {showProgress && (
          <div
            className="flex shrink-0 items-center gap-2.5 md:w-[220px]"
            title={`${progress.summary} done`}
          >
            <div
              role="progressbar"
              aria-label="Course progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.percent}
              className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-border md:block"
            >
              <div className="h-full rounded-full bg-accent" style={{ width: `${progress.percent}%` }} />
            </div>
            <span className="text-xs font-semibold text-foreground">{progress.percent}%</span>
          </div>
        )}
        {askInstructor && <AskInstructorButton>{askInstructor}</AskInstructorButton>}
        <ThemeToggle />
        {!role && (
          <Link
            href={loginHref(`/courses/${slug}`)}
            className="inline-flex min-h-10 shrink-0 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            Log in
          </Link>
        )}
      </div>
    </header>
  );
}

function Kbd({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <kbd
      aria-label={label}
      className="rounded-[5px] border border-border px-[5px] py-px font-sans text-[11px] leading-4 text-muted"
    >
      {children}
    </kbd>
  );
}

const navBtn =
  "inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Bottom bar: "← Previous: …" (ghost), keyboard hints, "Next: … →"
 * (primary). */
export function ItemNav({
  slug,
  prev,
  next,
  keyboard = true,
  completeHint = false,
}: {
  slug: string;
  prev: CurriculumItem | null;
  next: CurriculumItem | null;
  /** Off on quiz pages, where the keys belong to the answer options. */
  keyboard?: boolean;
  /** Show the "M mark complete" hint (lesson pages with completion). */
  completeHint?: boolean;
}) {
  return (
    <>
      {keyboard && (
        <KeyboardNav
          prevHref={prev ? curriculumItemHref(slug, prev) : null}
          nextHref={next ? curriculumItemHref(slug, next) : null}
        />
      )}
      <nav
        aria-label="Lesson navigation"
        className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 print:hidden"
      >
        {prev ? (
          <Link
            href={curriculumItemHref(slug, prev)}
            className={`${navBtn} max-w-full border border-border text-foreground hover:bg-surface sm:max-w-[45%]`}
          >
            <span className="truncate">← Previous: {prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {keyboard && (
          <span className="hidden items-center gap-1.5 text-xs text-muted xl:flex">
            <Kbd label="Left arrow">←</Kbd>
            <Kbd label="Right arrow">→</Kbd>
            previous / next
            {completeHint && (
              <>
                {" · "}
                <Kbd label="M">M</Kbd> mark complete
              </>
            )}
          </span>
        )}
        {next ? (
          <Link
            href={curriculumItemHref(slug, next)}
            className={`${navBtn} max-w-full bg-accent text-accent-foreground hover:bg-accent-hover sm:max-w-[45%]`}
          >
            <span className="truncate">Next: {next.title} →</span>
          </Link>
        ) : (
          <Link href={`/courses/${slug}`} className={`${navBtn} border border-border text-foreground hover:bg-surface`}>
            Back to course
          </Link>
        )}
      </nav>
    </>
  );
}
