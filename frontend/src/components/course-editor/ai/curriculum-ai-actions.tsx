"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { fillEmptyLessonsAction } from "@/app/instructor/courses/ai-actions";
import { ConfirmDialog } from "@/components/admin/course-studio/confirm-dialog";
import { LayersIcon, SparkleIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { inr, num, type Money } from "@/lib/course-studio";

const ACTION =
  "inline-flex min-h-10 min-w-0 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

/**
 * Above the curriculum tree (admin, studio on): "Fill N empty lessons with AI"
 * (with the estimate first) and "Add section with AI" (opens the
 * `?item=ai-section` pane).
 */
export function CurriculumAIActions({
  courseId,
  emptyLessons,
  perLesson,
  addSectionHref,
  addSectionSelected,
}: {
  courseId: string;
  emptyLessons: { id: string; title: string }[];
  perLesson: Money;
  addSectionHref: string;
  addSectionSelected: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const n = emptyLessons.length;
  const total = num(perLesson) * n;

  async function fill() {
    setBusy(true);
    const r = await fillEmptyLessonsAction(courseId);
    setBusy(false);
    if (!r.ok) {
      toast.error(r.error);
      return;
    }
    const { queued, remaining } = r.data;
    if (queued === 0)
      toast.info(
        remaining > 0
          ? `Nothing was queued: the ${remaining} empty lesson${remaining === 1 ? " is" : "s are"} busy with other AI work. Try again when it finishes.`
          : "Nothing was queued: no lesson is empty now.",
      );
    else
      toast.success(
        `Queued ${queued} lesson${queued === 1 ? "" : "s"}. Progress shows above the curriculum.` +
          (remaining > 0 ? ` ${remaining} more empty lesson${remaining === 1 ? "" : "s"}; run Fill again after these.` : ""),
      );
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-accent/30 bg-accent/5 p-2.5">
      <p className="flex items-center gap-1.5 px-0.5 text-xs font-semibold uppercase tracking-wide text-muted">
        <SparkleIcon className="h-3.5 w-3.5" /> AI
      </p>
      <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 lg:grid-cols-1">
        {n > 0 ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={`${ACTION} border-accent bg-accent text-accent-foreground hover:bg-accent-hover`}
          >
            <SparkleIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">
              Fill {n} empty lesson{n === 1 ? "" : "s"}
            </span>
          </button>
        ) : (
          <p className="flex min-h-10 items-center justify-center rounded-md border border-dashed border-border px-3 text-center text-xs text-muted">
            No empty lessons
          </p>
        )}
        <Link
          href={addSectionHref}
          scroll={false}
          aria-current={addSectionSelected ? "true" : undefined}
          className={`${ACTION} ${
            addSectionSelected
              ? "border-accent bg-accent/15 text-foreground ring-1 ring-accent/60"
              : "border-border bg-surface text-foreground hover:bg-background"
          }`}
        >
          <LayersIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">Add section with AI</span>
        </Link>
      </div>

      <ConfirmDialog
        open={open}
        title={`Fill ${n} empty lesson${n === 1 ? "" : "s"} with AI?`}
        confirmLabel={`Fill ${n} lesson${n === 1 ? "" : "s"}`}
        pendingLabel="Queuing…"
        pending={busy}
        onConfirm={fill}
        onCancel={() => setOpen(false)}
      >
        <p>
          For each lesson with no video and almost no text, the AI writes a narration script, reviews it, plans the scenes, and
          writes the reading text and a short quiz, using the course, its section and the lessons around it as context.
        </p>
        {n > 50 && <p>The first 50 are queued now; run Fill again after these for the rest.</p>}
        <ul className="max-h-40 list-disc overflow-y-auto rounded-md border border-border bg-background py-2 pl-8 pr-3 text-foreground">
          {emptyLessons.map((l) => (
            <li key={l.id} className="break-words">
              {l.title}
            </li>
          ))}
        </ul>
        <p className="rounded-md border border-border bg-background px-3 py-2 text-foreground">
          Estimated cost: about <strong className="tabular-nums">{inr(Math.round(total))}</strong> of Azure credit
          <span className="text-muted"> ({inr(perLesson)} a lesson)</span>.
          <span className="block text-xs text-muted">
            A rough guide. Work pauses itself at the daily or period limit. Videos are made separately, per lesson.
          </span>
        </p>
      </ConfirmDialog>
    </div>
  );
}
