import Link from "next/link";

import {
  curriculumItemHref,
  flattenCurriculum,
  sectionEntries,
} from "@/lib/curriculum";
import { formatClockDuration } from "@/lib/format";
import { CourseCatalogDetail } from "@/lib/types";
import { PushOptIn } from "@/components/push-opt-in";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  LayersIcon,
  PlayCircleIcon,
  QuizIcon,
} from "@/components/ui/icons";
import { isPracticeLab, LabKindIcon, PracticeBadge } from "@/components/lab-kind";
import { courseProgress } from "@/components/lesson-viewer/study-bar";

/**
 * What a student who already has access sees on a course page: the title
 * with their progress and a "Continue" button, the course content, and the
 * same right-hand sidebar as the full page. The marketing material
 * (description, highlights, stats, tools, outcomes, reviews) is for people
 * deciding whether to enroll, so it's left out here.
 */
export function EnrolledCourseView({
  course,
  slug,
  sidebar,
  extra,
}: {
  course: CourseCatalogDetail;
  slug: string;
  sidebar: React.ReactNode;
  /** Shown under the progress header: the completion nudge and skills/jobs teaser (Premium). */
  extra?: React.ReactNode;
}) {
  // Lessons, labs and quizzes all count toward progress (P10-25).
  const { done, total, percent, summary } = courseProgress(course);

  // Resume at the first unfinished item (lesson, lab or quiz) in curriculum
  // order; once everything is done, "Review course" goes back to the start.
  const curriculum = flattenCurriculum(course.sections, course.labs);
  const completedKeys = new Set([
    ...course.sections.flatMap((s) => s.lessons.filter((l) => l.completed).map((l) => `lesson-${l.id}`)),
    ...course.sections.flatMap((s) => s.quizzes.filter((q) => q.completed).map((q) => `quiz-${q.id}`)),
    ...course.labs.filter((l) => l.completed).map((l) => `lab-${l.id}`),
  ]);
  const resume =
    curriculum.find((item) => !completedKeys.has(`${item.kind}-${item.id}`)) ??
    curriculum[0] ??
    null;
  const allDone = total > 0 && done === total;
  const resumeSectionId = resume?.sectionId ?? null;
  const unassignedLabs = course.labs.filter((lab) => !lab.section_id);

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-7xl px-6 py-8 sm:py-10">
        <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href="/student/my-courses" className="hover:text-foreground">
            My Courses
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-foreground">{course.title}</span>
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
          <div className="flex min-w-0 flex-col">
            <PushOptIn audience="course" className="mb-6" />
            <header className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {course.title}
                </h1>
                {total > 0 && (
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-background">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="text-sm text-muted">
                      {percent}% · {summary}
                    </span>
                  </div>
                )}
              </div>
              {resume && (
                <Link
                  href={curriculumItemHref(slug, resume)}
                  className="shrink-0 rounded-md bg-accent px-5 py-2.5 text-center text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  {allDone
                    ? "Review course"
                    : done === 0
                      ? "Start learning"
                      : "Continue learning"}
                </Link>
              )}
            </header>

            {extra && <div className="mt-6 flex flex-col gap-6">{extra}</div>}

            <section className="mt-6 flex flex-col gap-3">
              <h2 className="text-lg font-semibold text-foreground">
                Course Content
              </h2>
              <div className="flex flex-col gap-2">
                {course.sections.map((section, index) => {
                  const entries = sectionEntries(section, course.labs);
                  const sectionDone = entries.filter((e) => e.item.completed).length;
                  const open = resumeSectionId
                    ? section.id === resumeSectionId
                    : index === 0;
                  return (
                    <details
                      key={section.id}
                      open={open}
                      className="group overflow-hidden rounded-lg border border-border bg-surface"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                        <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                          <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                          <span className="truncate">{section.title}</span>
                        </span>
                        {entries.length > 0 && (
                          <span className="shrink-0 text-xs text-muted">
                            {sectionDone}/{entries.length}
                          </span>
                        )}
                      </summary>
                      <ul className="flex flex-col divide-y divide-border border-t border-border">
                        {entries.map((entry) => {
                          const isResume =
                            resume?.kind === entry.kind &&
                            resume.id === entry.item.id;
                          const completed = Boolean(entry.item.completed);
                          return (
                            <li key={`${entry.kind}-${entry.item.id}`}>
                              <Link
                                href={curriculumItemHref(slug, {
                                  kind: entry.kind,
                                  id: entry.item.id,
                                  title: entry.item.title,
                                  order: entry.item.order,
                                  sectionId: section.id,
                                  sectionTitle: section.title,
                                })}
                                className={`flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                                  isResume
                                    ? "bg-accent/10 font-medium text-accent"
                                    : "text-foreground hover:bg-background/60"
                                }`}
                              >
                                {completed ? (
                                  <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-500" />
                                ) : entry.kind === "lesson" ? (
                                  entry.item.type === "VIDEO" ? (
                                    <PlayCircleIcon className="h-4 w-4 shrink-0 text-muted" />
                                  ) : (
                                    <LayersIcon className="h-4 w-4 shrink-0 text-muted" />
                                  )
                                ) : entry.kind === "quiz" ? (
                                  <QuizIcon className="h-4 w-4 shrink-0 text-muted" />
                                ) : (
                                  <LabKindIcon lab={entry.item} className="h-4 w-4 shrink-0 text-muted" />
                                )}
                                <span className="min-w-0 flex-1 truncate">
                                  {entry.item.title}
                                </span>
                                {entry.kind === "lab" && isPracticeLab(entry.item) && <PracticeBadge />}
                                {entry.kind === "lesson" &&
                                entry.item.duration_seconds ? (
                                  <span className="shrink-0 text-xs text-muted">
                                    {formatClockDuration(
                                      entry.item.duration_seconds,
                                    )}
                                  </span>
                                ) : entry.kind === "quiz" ? (
                                  <span className="shrink-0 text-xs text-muted">
                                    {entry.item.question_count} Q
                                  </span>
                                ) : null}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                  );
                })}

                {unassignedLabs.length > 0 && (
                  <details className="group overflow-hidden rounded-lg border border-border bg-surface">
                    <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-medium text-foreground [&::-webkit-details-marker]:hidden">
                      <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                      <span className="flex-1">Additional Labs</span>
                      <span className="shrink-0 text-xs font-normal text-muted">
                        {unassignedLabs.filter((lab) => lab.completed).length}/{unassignedLabs.length}
                      </span>
                    </summary>
                    <ul className="flex flex-col divide-y divide-border border-t border-border">
                      {unassignedLabs.map((lab) => (
                        <li key={lab.id}>
                          <Link
                            href={`/courses/${slug}/labs/${lab.id}`}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-background/60"
                          >
                            {lab.completed ? (
                              <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-500" />
                            ) : (
                              <LabKindIcon lab={lab} className="h-4 w-4 shrink-0 text-muted" />
                            )}
                            <span className="min-w-0 flex-1 truncate">
                              {lab.title}
                            </span>
                            {isPracticeLab(lab) && <PracticeBadge />}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            </section>
          </div>
          {sidebar}
        </div>
      </div>
    </main>
  );
}
