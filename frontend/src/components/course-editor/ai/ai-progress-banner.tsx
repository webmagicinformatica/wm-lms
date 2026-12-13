"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { courseJobsControlAction } from "@/app/instructor/courses/ai-actions";
import { BTN_PRIMARY, BTN_SECONDARY, ProgressBar, Spinner } from "@/components/admin/course-studio/ui";
import { SparkleIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { inr, type CourseAI } from "@/lib/course-studio";

/**
 * Curriculum tab: what the AI is doing on this course right now (items done of
 * total, failures, spend) with Pause / Resume for every job behind it. The
 * page refreshes itself while work runs (see CourseAIRefresh), so the numbers
 * here move on their own.
 */
export function AIProgressBanner({ courseId, active }: { courseId: string; active: CourseAI["active"] }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<null | "pause" | "resume">(null);

  const paused = active.paused_reason !== null;
  const finished = active.items_done + active.items_failed >= active.items_total;
  const working = !paused && !finished;

  async function control(action: "pause" | "resume") {
    setBusy(action);
    const r = await courseJobsControlAction(courseId, active.job_ids, action);
    setBusy(null);
    if (!toast.fromResult(r, action === "pause" ? "Paused. The current step finishes first." : "Resumed.")) return;
    router.refresh();
  }

  const heading = paused ? "AI work is paused" : working ? "The AI is working on this course" : "AI work finished";

  return (
    <section
      aria-labelledby="ai-progress-title"
      className={`flex min-w-0 flex-col gap-3 rounded-xl border p-4 shadow-sm sm:flex-row sm:items-center sm:gap-5 ${
        paused ? "border-warning/40 bg-warning/5" : "border-accent/40 bg-accent/5"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden="true"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${paused ? "bg-warning/15 text-warning" : "bg-accent/15"}`}
        >
          {working ? <Spinner className="h-4 w-4" /> : <SparkleIcon className="h-5 w-5" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h2 id="ai-progress-title" className="text-sm font-semibold" aria-live="polite">
              {heading}
            </h2>
            <p className="text-xs tabular-nums text-muted">
              <span className="font-medium text-foreground">
                {active.items_done} of {active.items_total}
              </span>{" "}
              done
              {active.items_running > 0 && <> · {active.items_running} running</>}
              {active.items_failed > 0 && <span className="text-danger"> · {active.items_failed} failed</span>} · spent{" "}
              <span className="text-foreground">{inr(active.cost_inr)}</span>
            </p>
          </div>
          <ProgressBar
            value={active.items_done}
            max={Math.max(1, active.items_total)}
            tone={paused ? "warning" : finished ? "success" : "accent"}
            label="AI items done"
          />
          {paused && active.paused_reason && <p className="break-words text-xs text-warning">{active.paused_reason}</p>}
          {!paused && (
            <p className="text-xs text-muted">
              Lessons update in the curriculum as each one is written. You can keep editing meanwhile.
            </p>
          )}
        </div>
      </div>
      {active.job_ids.length > 0 && (paused || working) && (
        <div className="flex shrink-0 sm:self-center">
          {paused ? (
            <button type="button" className={`${BTN_PRIMARY} w-full sm:w-auto`} disabled={busy !== null} onClick={() => control("resume")}>
              {busy === "resume" ? "Resuming…" : "Resume"}
            </button>
          ) : (
            <button type="button" className={`${BTN_SECONDARY} w-full sm:w-auto`} disabled={busy !== null} onClick={() => control("pause")}>
              {busy === "pause" ? "Pausing…" : "Pause"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
