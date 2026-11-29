"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { LabPublic, SectionPublic } from "@/lib/types";
import { SectionEntry, sectionEntries } from "@/lib/curriculum";
import { formatCompactDuration } from "@/lib/format";
import {
  CheckCircleIcon,
  ChevronsLeftIcon,
  LockIcon,
  QuizIcon,
  SearchIcon,
} from "@/components/ui/icons";
import { collapseCurriculum } from "@/components/lesson-viewer/lesson-prefs";
import { LabKindIcon, labKindLabel } from "@/components/lab-kind";

type Current = { currentLessonId?: string; currentQuizId?: string; currentLabId?: string };

type Group = { id: string; title: string; entries: SectionEntry[] };

/** Sections (+ the "Additional Labs" bucket for labs without a section), in
 * curriculum order. Shared by the sidebar and the rail. */
function curriculumGroups(sections: SectionPublic[], labs: LabPublic[]): Group[] {
  const unassigned = labs.filter((lab) => !lab.section_id).sort((a, b) => a.order - b.order);
  return [
    ...sections.map((section, i) => ({
      id: section.id,
      // "4. Networking at scale" -- matches "Section 4" in the study bar.
      title: `${i + 1}. ${section.title}`,
      entries: sectionEntries(section, labs),
    })),
    ...(unassigned.length > 0
      ? [{ id: "additional-labs", title: "Additional Labs", entries: unassigned.map((item) => ({ kind: "lab" as const, item })) }]
      : []),
  ];
}

function isCurrentEntry(entry: SectionEntry, c: Current) {
  return (
    (entry.kind === "lesson" && entry.item.id === c.currentLessonId) ||
    (entry.kind === "quiz" && entry.item.id === c.currentQuizId) ||
    (entry.kind === "lab" && entry.item.id === c.currentLabId)
  );
}

function entryHref(slug: string, entry: SectionEntry) {
  const path = entry.kind === "lesson" ? "lessons" : entry.kind === "quiz" ? "quizzes" : "labs";
  return `/courses/${slug}/${path}/${entry.item.id}`;
}

/** "Video · 14m", "Reading · 8m", "Lab · 35m", "Quiz · 10 Qs". */
function entryMeta(entry: SectionEntry) {
  if (entry.kind === "quiz") return `Quiz · ${entry.item.question_count} Q${entry.item.question_count === 1 ? "" : "s"}`;
  const kind = entry.kind === "lab" ? labKindLabel(entry.item) : entry.item.type === "VIDEO" ? "Video" : "Reading";
  const length = entry.item.duration_seconds ? formatCompactDuration(entry.item.duration_seconds) : null;
  return length ? `${kind} · ${length}` : kind;
}

/** Lessons are numbered 1, 2, 3… across the whole course (the same numbers
 * as the collapsed rail); labs and quizzes aren't numbered. */
function lessonNumbers(groups: Group[]) {
  const numbers = new Map<string, number>();
  let n = 0;
  for (const group of groups) {
    for (const entry of group.entries) if (entry.kind === "lesson") numbers.set(entry.item.id, ++n);
  }
  return numbers;
}

/**
 * The course content column (LessonPlayer mockup): a "Course content"
 * header with a search box that filters items as you type, then one
 * collapsible block per section (title + "2/6 done · 1h 40m"). Each item
 * shows a mark (✓ when done, its lesson number, a lab/quiz icon, or a lock
 * when the viewer can't open it), its title and "kind · length"; the
 * current item is highlighted and marked aria-current="page".
 */
export function LessonSidebar({
  slug,
  sections,
  labs = [],
  currentLessonId,
  currentQuizId,
  currentLabId,
  unlocked = false,
  footer,
}: {
  slug: string;
  sections: SectionPublic[];
  labs?: LabPublic[];
  currentLessonId?: string;
  currentQuizId?: string;
  currentLabId?: string;
  /** Viewer can open every item (enrolled, subscribed or staff): no lock icons. */
  unlocked?: boolean;
  /** Shown under the sections (the course's instructor profile). */
  footer?: React.ReactNode;
}) {
  const current: Current = { currentLessonId, currentQuizId, currentLabId };
  const groups = curriculumGroups(sections, labs);
  const numbers = lessonNumbers(groups);
  const searchId = useId();

  const [query, setQuery] = useState("");
  // Sections the viewer opened/closed by hand; otherwise only the one with
  // the current item starts open.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const q = query.trim().toLowerCase();

  const visible = groups
    .map((group) => ({
      ...group,
      matches: q ? group.entries.filter((e) => e.item.title.toLowerCase().includes(q)) : group.entries,
    }))
    .filter((group) => !q || group.matches.length > 0);

  return (
    <nav aria-label="Course content" className="flex w-full flex-col">
      <div className="flex flex-col gap-2.5 border-b border-border px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-foreground">Course content</h2>
          <button
            type="button"
            onClick={collapseCurriculum}
            aria-label="Collapse course content"
            title="Collapse course content"
            className="-my-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:flex"
          >
            <ChevronsLeftIcon className="h-4 w-4" />
          </button>
        </div>
        <label
          htmlFor={searchId}
          className="flex min-h-10 items-center gap-2 rounded-[10px] border border-border bg-background px-3 focus-within:border-accent"
        >
          <SearchIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search lessons"
            placeholder="Search lessons"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
      </div>

      {visible.length === 0 && <p className="px-4 py-6 text-[13px] text-muted">No lessons match “{query.trim()}”.</p>}

      {visible.map((group) => {
        const containsCurrent = group.entries.some((e) => isCurrentEntry(e, current));
        const open = q ? true : (toggled[group.id] ?? containsCurrent);
        const lessons = group.entries.filter((e) => e.kind === "lesson");
        const done = lessons.filter((e) => e.kind === "lesson" && e.item.completed).length;
        const duration = formatCompactDuration(
          group.entries.reduce((sum, e) => sum + (e.kind === "quiz" ? 0 : (e.item.duration_seconds ?? 0)), 0),
        );
        const meta = [
          lessons.length > 0 ? `${done}/${lessons.length} done` : `${group.entries.length} item${group.entries.length === 1 ? "" : "s"}`,
          duration,
        ]
          .filter(Boolean)
          .join(" · ");
        const panelId = `${searchId}-${group.id}`;
        return (
          <div key={group.id} className="border-b border-border">
            <button
              type="button"
              onClick={() => setToggled((t) => ({ ...t, [group.id]: !open }))}
              aria-expanded={open}
              aria-controls={panelId}
              disabled={Boolean(q)}
              className="flex min-h-11 w-full items-center gap-2.5 px-4 py-3 text-left text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:cursor-default"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[13px] font-semibold leading-snug">{group.title}</span>
                <span className="text-xs text-muted">{meta}</span>
              </span>
              <span className="shrink-0 text-xs text-muted">{open ? "Hide" : "Show"}</span>
            </button>
            {open && (
              <ul id={panelId} className="flex flex-col px-2 pb-2">
                {group.matches.map((entry) => {
                  const isCurrent = isCurrentEntry(entry, current);
                  const completed = entry.kind === "lesson" && entry.item.completed;
                  const canOpen = isCurrent || unlocked || entry.item.is_preview;
                  return (
                    <li key={`${entry.kind}-${entry.item.id}`}>
                      <Link
                        href={entryHref(slug, entry)}
                        aria-current={isCurrent ? "page" : undefined}
                        className={`flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 py-[9px] text-foreground transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                          isCurrent ? "bg-accent/15" : "hover:bg-background"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                            completed
                              ? "bg-accent text-accent-foreground"
                              : isCurrent
                                ? "border-2 border-accent text-accent"
                                : "border-2 border-border text-muted"
                          }`}
                        >
                          {completed ? (
                            "✓"
                          ) : !canOpen ? (
                            <LockIcon className="h-2.5 w-2.5" />
                          ) : entry.kind === "lesson" ? (
                            numbers.get(entry.item.id)
                          ) : entry.kind === "quiz" ? (
                            <QuizIcon className="h-2.5 w-2.5" />
                          ) : (
                            <LabKindIcon lab={entry.item} className="h-2.5 w-2.5" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 text-[13px] leading-[1.35]">
                          {entry.item.title}
                          {completed && <span className="sr-only"> (done)</span>}
                          {!canOpen && <span className="sr-only"> (locked)</span>}
                        </span>
                        <span className="shrink-0 text-[11px] text-muted">{entryMeta(entry)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
      {footer}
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
  const current: Current = { currentLessonId, currentQuizId, currentLabId };
  const groups = curriculumGroups(sections, labs);
  const numbers = lessonNumbers(groups);

  return (
    <nav aria-label="Course content" className="flex flex-col items-center gap-1.5">
      {groups.map((group, groupIndex) => (
        <div key={group.id} className="flex flex-col items-center gap-1.5">
          {groupIndex > 0 && <span title={group.title} className="my-1.5 h-px w-6 bg-border" />}
          {group.entries.map((entry) => {
            const isCurrent = isCurrentEntry(entry, current);
            const done = entry.kind === "lesson" && entry.item.completed;
            const open = isCurrent || unlocked || entry.item.is_preview;
            const lessonNumber = entry.kind === "lesson" ? numbers.get(entry.item.id) : undefined;
            const kindLabel =
              entry.kind === "lesson" ? `Lesson ${lessonNumber}` : entry.kind === "quiz" ? "Quiz" : labKindLabel(entry.item);
            // Titles often already start with "Lab:" / "Quiz:"; don't say it twice.
            const label = new RegExp(`^${kindLabel}\\b`, "i").test(entry.item.title)
              ? entry.item.title
              : `${kindLabel}: ${entry.item.title}`;
            return (
              <Link
                key={`${entry.kind}-${entry.item.id}`}
                href={entryHref(slug, entry)}
                title={`${label}${done ? " (done)" : ""}`}
                aria-label={`${label}${done ? ", done" : ""}`}
                aria-current={isCurrent ? "page" : undefined}
                data-current={isCurrent ? "true" : undefined}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                  isCurrent
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : done
                      ? "bg-success/10 text-success hover:bg-success/20"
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
                  <LabKindIcon lab={entry.item} className="h-4 w-4" />
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
