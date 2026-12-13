"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import {
  createSectionAction,
  reorderSectionContentAction,
  reorderSectionsAction,
} from "@/app/instructor/courses/actions";
import type { CurriculumTreeData, TreeIcon, TreeRow } from "@/components/course-editor/curriculum-model";
import { SubmitButton } from "@/components/ui/submit-button";
import type { LessonBadge } from "@/lib/course-studio";
import {
  BeakerIcon,
  BookOpenIcon,
  FileTextIcon,
  GripVerticalIcon,
  PlayCircleIcon,
  PlusIcon,
  QuizIcon,
} from "@/components/ui/icons";

const ICONS: Record<TreeIcon, (props: { className?: string }) => React.ReactNode> = {
  video: PlayCircleIcon,
  text: BookOpenIcon,
  quiz: QuizIcon,
  lab: BeakerIcon,
  doc: FileTextIcon,
};

type DragState = { type: "section"; index: number } | { type: "entry"; sectionId: string; index: number };

function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/**
 * Left pane of the Curriculum tab: sections with their lessons, quizzes,
 * labs and docs. Each row links to `?item=` so the right pane edits it.
 * Sections, and items within a section, can be dragged to reorder (native
 * HTML5 drag and drop); the same moves are available from the keyboard as
 * Move up / Move down in the selected item's pane, which use the existing
 * one-step reorder actions.
 */
export function CurriculumTree({
  courseId,
  tree,
  selected,
  badges,
  aiActions,
}: {
  courseId: string;
  tree: CurriculumTreeData;
  selected: string | null;
  /** AI status per row key ("lesson:<id>"), admin + studio on only. */
  badges?: Record<string, LessonBadge>;
  /** The AI actions (Fill empty lessons, Add section with AI), shown under the heading. */
  aiActions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [drag, setDrag] = useState<DragState | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const query = new URLSearchParams(searchParams.toString());
  query.delete("error");
  query.set("tab", "curriculum");
  const returnTo = `${pathname}?${query.toString()}`;

  function hrefFor(key: string) {
    const params = new URLSearchParams(query);
    params.set("item", key);
    return `${pathname}?${params.toString()}`;
  }

  function endDrag() {
    setDrag(null);
    setDropTarget(null);
  }

  function dropSection(targetIndex: number) {
    if (drag?.type !== "section" || drag.index === targetIndex) return endDrag();
    const ids = moveItem(
      tree.sections.map((s) => s.id),
      drag.index,
      targetIndex,
    );
    endDrag();
    startTransition(() => reorderSectionsAction(courseId, ids, returnTo));
  }

  function dropEntry(sectionId: string, entries: TreeRow[], targetIndex: number) {
    if (drag?.type !== "entry" || drag.sectionId !== sectionId || drag.index === targetIndex) return endDrag();
    const refs = moveItem(entries, drag.index, targetIndex).map((row) => ({
      kind: row.kind as "lesson" | "quiz" | "lab",
      id: row.id,
    }));
    endDrag();
    startTransition(() => reorderSectionContentAction(courseId, sectionId, refs, returnTo));
  }

  function rowLink(row: TreeRow, draggable: boolean) {
    const Icon = ICONS[row.icon];
    const isSelected = selected === row.key;
    const badge = badges?.[row.key];
    return (
      <Link
        href={hrefFor(row.key)}
        scroll={false}
        aria-current={isSelected ? "true" : undefined}
        className={`flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
          isSelected ? "bg-accent/15 font-medium text-foreground ring-1 ring-accent/60" : "hover:bg-background"
        }`}
      >
        {draggable && <GripVerticalIcon className="h-3.5 w-3.5 shrink-0 cursor-grab text-muted" />}
        <span className="shrink-0 text-muted">
          <Icon className="h-4 w-4" />
        </span>
        <span className="sr-only">{row.typeLabel}:</span>
        <span className="min-w-0 flex-1 truncate">{row.title}</span>
        {row.preview && (
          <span className="shrink-0 rounded border border-border px-1.5 text-[11px] text-muted">Preview</span>
        )}
        {badge && (
          <span className={`${badge.className} shrink-0`} title={badge.label}>
            {badge.live && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
            <span aria-hidden="true">{badge.short}</span>
            <span className="sr-only">{badge.label}</span>
          </span>
        )}
        {row.meta && (
          <span className={`shrink-0 text-xs text-muted ${badge ? "hidden sm:inline lg:hidden xl:inline" : ""}`}>{row.meta}</span>
        )}
      </Link>
    );
  }

  return (
    <section aria-label="Curriculum outline" className="flex flex-col gap-3" aria-busy={pending}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">Curriculum</h2>
        <span className="text-xs text-muted">
          {tree.sections.length} section{tree.sections.length === 1 ? "" : "s"} · {tree.itemCount} item
          {tree.itemCount === 1 ? "" : "s"}
        </span>
      </div>
      {aiActions}
      <p className="text-xs text-muted">
        Drag to reorder within a section, or select an item and use Move up / Move down. To move an
        item to another section, remove it here and add it there.
        <span role="status" aria-live="polite" className="ml-1 font-medium text-foreground">
          {pending ? "Saving new order…" : ""}
        </span>
      </p>

      {tree.sections.length === 0 && (
        <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted">
          No sections yet. Add the first one below.
        </p>
      )}

      <ol className={`flex flex-col gap-3 ${pending ? "opacity-60" : ""}`}>
        {tree.sections.map((section, sectionIndex) => {
          const sectionSelected = selected === section.key;
          const isSectionDropTarget = dropTarget === section.key && drag?.type === "section";
          return (
            <li
              key={section.id}
              onDragOver={(event) => {
                if (drag?.type !== "section") return;
                event.preventDefault();
                setDropTarget(section.key);
              }}
              onDrop={(event) => {
                if (drag?.type !== "section") return;
                event.preventDefault();
                dropSection(sectionIndex);
              }}
              className={`rounded-lg border bg-surface ${
                isSectionDropTarget ? "border-accent ring-1 ring-accent" : "border-border"
              }`}
            >
              <div
                draggable={!pending}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", section.key);
                  setDrag({ type: "section", index: sectionIndex });
                }}
                onDragEnd={endDrag}
                className="flex items-center gap-1 border-b border-border p-1.5"
              >
                <Link
                  href={hrefFor(section.key)}
                  scroll={false}
                  aria-current={sectionSelected ? "true" : undefined}
                  className={`flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                    sectionSelected ? "bg-accent/15 ring-1 ring-accent/60" : "hover:bg-background"
                  }`}
                >
                  <GripVerticalIcon className="h-4 w-4 shrink-0 cursor-grab text-muted" />
                  <span className="min-w-0 flex-1 truncate">
                    {sectionIndex + 1}. {section.title}
                  </span>
                  <span className="shrink-0 text-xs font-normal text-muted">
                    {section.entries.length + section.docs.length} item
                    {section.entries.length + section.docs.length === 1 ? "" : "s"}
                  </span>
                </Link>
                <Link
                  href={hrefFor(section.key)}
                  scroll={false}
                  aria-label={`Add content to ${section.title}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                >
                  <PlusIcon className="h-4 w-4" />
                </Link>
              </div>

              {section.entries.length + section.docs.length > 0 ? (
                <ul className="flex flex-col gap-0.5 p-1.5">
                  {section.entries.map((row, entryIndex) => {
                    const isDropTarget =
                      dropTarget === row.key && drag?.type === "entry" && drag.sectionId === section.id;
                    return (
                      <li
                        key={row.key}
                        draggable={!pending}
                        onDragStart={(event) => {
                          event.stopPropagation();
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", row.key);
                          setDrag({ type: "entry", sectionId: section.id, index: entryIndex });
                        }}
                        onDragEnd={endDrag}
                        onDragOver={(event) => {
                          if (drag?.type !== "entry" || drag.sectionId !== section.id) return;
                          event.preventDefault();
                          event.stopPropagation();
                          setDropTarget(row.key);
                        }}
                        onDrop={(event) => {
                          if (drag?.type !== "entry" || drag.sectionId !== section.id) return;
                          event.preventDefault();
                          event.stopPropagation();
                          dropEntry(section.id, section.entries, entryIndex);
                        }}
                        className={`flex rounded-md ${isDropTarget ? "outline-2 outline-dashed outline-accent" : ""}`}
                      >
                        {rowLink(row, true)}
                      </li>
                    );
                  })}
                  {section.docs.map((row) => (
                    <li key={row.key} className="flex">
                      {rowLink(row, false)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-3 py-2 text-xs text-muted">Empty section.</p>
              )}
            </li>
          );
        })}
      </ol>

      {tree.unassigned.length > 0 && (
        <section aria-labelledby="unassigned-heading" className="rounded-lg border border-border bg-surface">
          <h3 id="unassigned-heading" className="border-b border-border px-3 py-2 text-sm font-semibold">
            Not in a section
          </h3>
          <ul className="flex flex-col gap-0.5 p-1.5">
            {tree.unassigned.map((row) => (
              <li key={row.key} className="flex">
                {rowLink(row, false)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <form
        action={createSectionAction.bind(null, courseId)}
        className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-3"
      >
        <input type="hidden" name="return_to" value={returnTo} />
        <label htmlFor="new-section-title" className="text-sm font-medium">
          Add section
        </label>
        <div className="flex gap-2">
          <input
            id="new-section-title"
            name="title"
            placeholder="Section title"
            required
            className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
          />
          <SubmitButton
            pendingLabel="Adding…"
            className="flex min-h-10 shrink-0 items-center gap-1 rounded-md border border-border px-3 text-sm hover:bg-background"
          >
            <PlusIcon className="h-3.5 w-3.5" /> Add
          </SubmitButton>
        </div>
      </form>
    </section>
  );
}
