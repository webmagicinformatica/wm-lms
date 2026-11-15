import Link from "next/link";

import { LabPublic, LessonPublic, QuizSummaryPublic, SectionPublic } from "@/lib/types";
import { sectionEntries } from "@/lib/curriculum";
import { formatClockDuration, formatCompactDuration } from "@/lib/format";
import {
  BeakerIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  LayersIcon,
  LockIcon,
  PlayCircleIcon,
  QuizIcon,
} from "@/components/ui/icons";

export function LessonSidebar({
  slug,
  sections,
  labs = [],
  currentLessonId,
  currentQuizId,
  currentLabId,
  unlocked = false,
}: {
  slug: string;
  sections: SectionPublic[];
  labs?: LabPublic[];
  currentLessonId?: string;
  currentQuizId?: string;
  currentLabId?: string;
  /** Viewer can open every item (enrolled, subscribed or staff): no lock icons. */
  unlocked?: boolean;
}) {
  const unassignedLabs = labs.filter((lab) => !lab.section_id);

  function renderLesson(lesson: LessonPublic) {
    const isCurrent = lesson.id === currentLessonId;
    return (
      <li key={lesson.id}>
        <Link
          href={`/courses/${slug}/lessons/${lesson.id}`}
          className={`flex items-center gap-2 px-3 py-2.5 text-sm transition-colors ${
            isCurrent ? "bg-accent/10 font-medium text-accent" : "text-foreground hover:bg-background/60"
          }`}
        >
          {lesson.completed ? (
            <CheckCircleIcon
              className={`h-4 w-4 shrink-0 ${isCurrent ? "text-accent" : "text-emerald-500"}`}
            />
          ) : isCurrent || lesson.is_preview || unlocked ? (
            lesson.type === "VIDEO" ? (
              <PlayCircleIcon className={`h-4 w-4 shrink-0 ${isCurrent ? "text-accent" : "text-muted"}`} />
            ) : (
              <LayersIcon className={`h-4 w-4 shrink-0 ${isCurrent ? "text-accent" : "text-muted"}`} />
            )
          ) : (
            <LockIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
          )}
          <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
          {lesson.duration_seconds ? (
            <span className={`shrink-0 text-xs ${isCurrent ? "text-accent/80" : "text-muted"}`}>
              {formatClockDuration(lesson.duration_seconds)}
            </span>
          ) : null}
        </Link>
      </li>
    );
  }

  function renderQuiz(quiz: QuizSummaryPublic) {
    const isCurrent = quiz.id === currentQuizId;
    return (
      <li key={quiz.id}>
        <Link
          href={`/courses/${slug}/quizzes/${quiz.id}`}
          className={`flex items-center gap-2 px-3 py-2.5 text-sm transition-colors ${
            isCurrent ? "bg-accent/10 font-medium text-accent" : "text-foreground hover:bg-background/60"
          }`}
        >
          {isCurrent || quiz.is_preview || unlocked ? (
            <QuizIcon className={`h-4 w-4 shrink-0 ${isCurrent ? "text-accent" : "text-muted"}`} />
          ) : (
            <LockIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
          )}
          <span className="min-w-0 flex-1 truncate">{quiz.title}</span>
          <span className={`shrink-0 text-xs ${isCurrent ? "text-accent/80" : "text-muted"}`}>
            {quiz.question_count} Q
          </span>
        </Link>
      </li>
    );
  }

  function renderLab(lab: LabPublic) {
    const isCurrent = lab.id === currentLabId;
    return (
      <li key={lab.id}>
        <Link
          href={`/courses/${slug}/labs/${lab.id}`}
          className={`flex items-center gap-2 px-3 py-2.5 text-sm transition-colors ${
            isCurrent ? "bg-accent/10 font-medium text-accent" : "text-foreground hover:bg-background/60"
          }`}
        >
          {isCurrent || lab.is_preview || unlocked ? (
            <BeakerIcon className={`h-4 w-4 shrink-0 ${isCurrent ? "text-accent" : "text-muted"}`} />
          ) : (
            <LockIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
          )}
          <span className="min-w-0 flex-1 truncate">{lab.title}</span>
        </Link>
      </li>
    );
  }

  return (
    <nav className="flex w-full flex-col gap-2">
      <div className="flex flex-col gap-2">
        {sections.map((section) => {
          const sectionLabs = labs.filter((lab) => lab.section_id === section.id);
          const containsCurrent =
            section.lessons.some((lesson) => lesson.id === currentLessonId) ||
            section.quizzes.some((quiz) => quiz.id === currentQuizId) ||
            sectionLabs.some((lab) => lab.id === currentLabId);
          const lessonCount = section.lessons.length;
          const labCount = sectionLabs.length;
          const quizCount = section.quizzes.length;
          const sectionDuration = formatCompactDuration(
            section.lessons.reduce((sum, lesson) => sum + (lesson.duration_seconds ?? 0), 0),
          );
          const itemCounts = [
            lessonCount > 0 ? `${lessonCount} lesson${lessonCount === 1 ? "" : "s"}` : null,
            labCount > 0 ? `${labCount} lab${labCount === 1 ? "" : "s"}` : null,
            quizCount > 0 ? `${quizCount} quiz${quizCount === 1 ? "" : "zes"}` : null,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <details
              key={section.id}
              open={containsCurrent}
              className="group overflow-hidden rounded-lg border border-border bg-surface"
            >
              <summary className="flex cursor-pointer list-none flex-col gap-0.5 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-sm font-bold text-foreground">{section.title}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    {sectionDuration && <span className="text-xs text-muted">{sectionDuration}</span>}
                    <ChevronDownIcon className="h-3.5 w-3.5 text-muted transition-transform group-open:rotate-180" />
                  </span>
                </div>
                <span className="text-xs text-muted">{itemCounts}</span>
              </summary>
              <ul className="flex flex-col divide-y divide-border border-t border-border">
                {sectionEntries(section, labs).map((entry) =>
                  entry.kind === "lesson"
                    ? renderLesson(entry.item)
                    : entry.kind === "quiz"
                      ? renderQuiz(entry.item)
                      : renderLab(entry.item),
                )}
              </ul>
            </details>
          );
        })}
        {unassignedLabs.length > 0 && (
          <details
            open={unassignedLabs.some((lab) => lab.id === currentLabId)}
            className="group overflow-hidden rounded-lg border border-border bg-surface"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
              <span className="text-sm font-bold text-foreground">Additional Labs</span>
              <ChevronDownIcon className="h-3.5 w-3.5 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <ul className="flex flex-col divide-y divide-border border-t border-border">
              {unassignedLabs.map((lab) => {
                const isCurrent = lab.id === currentLabId;
                return (
                  <li key={lab.id}>
                    <Link
                      href={`/courses/${slug}/labs/${lab.id}`}
                      className={`flex items-center gap-2 px-3 py-2.5 text-sm transition-colors ${
                        isCurrent ? "bg-accent/10 font-medium text-accent" : "text-foreground hover:bg-background/60"
                      }`}
                    >
                      {isCurrent || lab.is_preview || unlocked ? (
                        <BeakerIcon className={`h-4 w-4 shrink-0 ${isCurrent ? "text-accent" : "text-muted"}`} />
                      ) : (
                        <LockIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
                      )}
                      <span className="min-w-0 flex-1 truncate">{lab.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </details>
        )}
      </div>
    </nav>
  );
}

/**
 * The collapsed course content: a slim strip with one square per item, in
 * curriculum order. Lessons are numbered 1, 2, 3… across the course (a tick
 * once done), labs and quizzes show their icon, sections are separated by a
 * thin rule, the current item is highlighted and every square links to its
 * item, with the title as the tooltip.
 */
export function LessonRail({
  slug,
  sections,
  labs = [],
  currentLessonId,
  currentQuizId,
  currentLabId,
  unlocked = false,
}: {
  slug: string;
  sections: SectionPublic[];
  labs?: LabPublic[];
  currentLessonId?: string;
  currentQuizId?: string;
  currentLabId?: string;
  unlocked?: boolean;
}) {
  let lessonNumber = 0;
  const groups = [
    ...sections.map((section) => ({ id: section.id, title: section.title, entries: sectionEntries(section, labs) })),
    ...(labs.some((lab) => !lab.section_id)
      ? [
          {
            id: "additional-labs",
            title: "Additional Labs",
            entries: labs.filter((lab) => !lab.section_id).map((item) => ({ kind: "lab" as const, item })),
          },
        ]
      : []),
  ];

  return (
    <nav aria-label="Course content" className="flex flex-col items-center gap-1.5">
      {groups.map((group, groupIndex) => (
        <div key={group.id} className="flex flex-col items-center gap-1.5">
          {groupIndex > 0 && <span title={group.title} className="my-1.5 h-px w-6 bg-border" />}
          {group.entries.map((entry) => {
            const isCurrent =
              (entry.kind === "lesson" && entry.item.id === currentLessonId) ||
              (entry.kind === "quiz" && entry.item.id === currentQuizId) ||
              (entry.kind === "lab" && entry.item.id === currentLabId);
            const done = entry.kind === "lesson" && entry.item.completed;
            const open = isCurrent || unlocked || entry.item.is_preview;
            if (entry.kind === "lesson") lessonNumber += 1;
            const path = entry.kind === "lesson" ? "lessons" : entry.kind === "quiz" ? "quizzes" : "labs";
            const kindLabel = entry.kind === "lesson" ? `Lesson ${lessonNumber}` : entry.kind === "quiz" ? "Quiz" : "Lab";
            // Titles often already start with "Lab:" / "Quiz:"; don't say it twice.
            const label = new RegExp(`^${kindLabel}\\b`, "i").test(entry.item.title)
              ? entry.item.title
              : `${kindLabel}: ${entry.item.title}`;
            return (
              <Link
                key={`${entry.kind}-${entry.item.id}`}
                href={`/courses/${slug}/${path}/${entry.item.id}`}
                title={`${label}${done ? " (done)" : ""}`}
                aria-label={`${label}${done ? ", done" : ""}`}
                aria-current={isCurrent ? "page" : undefined}
                data-current={isCurrent ? "true" : undefined}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                  isCurrent
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : done
                      ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
                      : "border border-border bg-surface text-muted hover:border-accent hover:text-foreground"
                }`}
              >
                {done && !isCurrent ? (
                  <CheckCircleIcon className="h-4 w-4" />
                ) : !open ? (
                  <LockIcon className="h-3.5 w-3.5" />
                ) : entry.kind === "lesson" ? (
                  lessonNumber
                ) : entry.kind === "quiz" ? (
                  <QuizIcon className="h-4 w-4" />
                ) : (
                  <BeakerIcon className="h-4 w-4" />
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
