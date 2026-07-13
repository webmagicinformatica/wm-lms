import Link from "next/link";

import { SectionPublic } from "@/lib/types";
import { formatClockDuration, formatCompactDuration } from "@/lib/format";
import {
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
  currentLessonId,
  currentQuizId,
}: {
  slug: string;
  sections: SectionPublic[];
  currentLessonId?: string;
  currentQuizId?: string;
}) {
  return (
    <nav className="flex w-full flex-col gap-2">
      <div className="flex flex-col gap-2">
        {sections.map((section) => {
          const containsCurrent =
            section.lessons.some((lesson) => lesson.id === currentLessonId) ||
            section.quizzes.some((quiz) => quiz.id === currentQuizId);
          const lessonCount = section.lessons.length;
          const sectionDuration = formatCompactDuration(
            section.lessons.reduce((sum, lesson) => sum + (lesson.duration_seconds ?? 0), 0),
          );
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
                <span className="text-xs text-muted">
                  {lessonCount} lesson{lessonCount === 1 ? "" : "s"}
                </span>
              </summary>
              <ul className="flex flex-col divide-y divide-border border-t border-border">
                {section.lessons.map((lesson) => {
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
                        ) : isCurrent || lesson.is_preview ? (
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
                })}
                {section.quizzes.map((quiz) => {
                  const isCurrent = quiz.id === currentQuizId;
                  return (
                    <li key={quiz.id}>
                      <Link
                        href={`/courses/${slug}/quizzes/${quiz.id}`}
                        className={`flex items-center gap-2 px-3 py-2.5 text-sm transition-colors ${
                          isCurrent ? "bg-accent/10 font-medium text-accent" : "text-foreground hover:bg-background/60"
                        }`}
                      >
                        {isCurrent || quiz.is_preview ? (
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
                })}
              </ul>
            </details>
          );
        })}
      </div>
    </nav>
  );
}
