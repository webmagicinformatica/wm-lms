"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  deleteJobAction,
  jobControlAction,
  regenerateItemAction,
  regenerateOutlineAction,
  renderItemAction,
  renderJobAction,
  retryItemAction,
} from "@/app/admin/course-studio/actions";
import { PlayCircleIcon, SparkleIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action-result";
import type { JobStatus, StudioItem } from "@/lib/course-studio";

import { ConfirmDialog } from "./confirm-dialog";
import { BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, BTN_SMALL, INPUT } from "./ui";

/** Pause / resume / cancel / delete, and "Render videos" for the whole job. */
export function JobControls({
  jobId,
  status,
  renderable,
  renderEnabled,
  approved,
}: {
  jobId: string;
  status: JobStatus;
  renderable: number;
  renderEnabled: boolean;
  /** The outline was approved (a course and items exist). */
  approved: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "cancel" | "delete" | "render">(null);

  async function run(name: string, fn: () => Promise<ActionResult>, success: string, after?: () => void) {
    setBusy(name);
    const r = await fn();
    setBusy(null);
    if (!toast.fromResult(r, success)) return;
    setDialog(null);
    if (after) after();
    else router.refresh();
  }

  const canPause = status === "building" || status === "outlining";
  const canResume = status === "paused";
  const canCancel = status === "building" || status === "paused" || status === "outlining";
  const canRender = (status === "building" || status === "paused" || status === "done") && renderable > 0;
  // The backend only deletes an approved job once it is cancelled; its course always stays.
  const canDelete = status === "cancelled" || (!approved && status !== "outlining");
  const canRetryOutline = status === "failed" && !approved;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canRender && (
        <button
          type="button"
          className={BTN_PRIMARY}
          disabled={busy !== null || !renderEnabled}
          title={renderEnabled ? undefined : "Video rendering is off in Studio settings"}
          onClick={() => setDialog("render")}
        >
          <PlayCircleIcon className="h-4 w-4" /> Render videos ({renderable})
        </button>
      )}
      {canRetryOutline && (
        <button
          type="button"
          className={BTN_PRIMARY}
          disabled={busy !== null}
          onClick={() => run("outline", () => regenerateOutlineAction(jobId, ""), "Writing the outline again.")}
        >
          <SparkleIcon className="h-4 w-4" />
          {busy === "outline" ? "Starting…" : "Write the outline again"}
        </button>
      )}
      {canPause && (
        <button
          type="button"
          className={BTN_SECONDARY}
          disabled={busy !== null}
          onClick={() => run("pause", () => jobControlAction(jobId, "pause"), "Paused. The current step finishes first.")}
        >
          {busy === "pause" ? "Pausing…" : "Pause"}
        </button>
      )}
      {canResume && (
        <button
          type="button"
          className={BTN_PRIMARY}
          disabled={busy !== null}
          onClick={() => run("resume", () => jobControlAction(jobId, "resume"), "Resumed.")}
        >
          {busy === "resume" ? "Resuming…" : "Resume"}
        </button>
      )}
      {canCancel && (
        <button type="button" className={BTN_DANGER} disabled={busy !== null} onClick={() => setDialog("cancel")}>
          Cancel job
        </button>
      )}
      {canDelete && (
        <button type="button" className={BTN_DANGER} disabled={busy !== null} onClick={() => setDialog("delete")}>
          Delete job
        </button>
      )}

      <ConfirmDialog
        open={dialog === "render"}
        title={`Render ${renderable} video${renderable === 1 ? "" : "s"}?`}
        confirmLabel="Start rendering"
        pendingLabel="Starting…"
        pending={busy === "render"}
        onConfirm={() => run("render", () => renderJobAction(jobId), "Rendering started. Each video takes a few minutes.")}
        onCancel={() => setDialog(null)}
      >
        <p>
          Every finished lesson with a narration script and no video yet is sent to GitHub Actions. The narration voice and
          rendering cost nothing; it uses no Azure credit.
        </p>
        <p>When a video is ready, its lesson becomes a video lesson in the draft course. Nothing is published.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "cancel"}
        title="Cancel this job?"
        tone="danger"
        confirmLabel="Cancel job"
        pendingLabel="Cancelling…"
        pending={busy === "cancel"}
        onConfirm={() => run("cancel", () => jobControlAction(jobId, "cancel"), "Job cancelled.")}
        onCancel={() => setDialog(null)}
      >
        <p>
          The studio stops writing lessons for this course. Anything already written stays in the draft course, and the
          money already spent isn&apos;t refunded. A cancelled job can&apos;t be resumed, but it can then be deleted.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "delete"}
        title="Delete this job?"
        tone="danger"
        confirmLabel="Delete job"
        pendingLabel="Deleting…"
        pending={busy === "delete"}
        onConfirm={() =>
          run("delete", () => deleteJobAction(jobId), "Job deleted.", () => router.push("/instructor/courses/new?ai=1"))
        }
        onCancel={() => setDialog(null)}
      >
        <p>
          Removes the job and its working copies (outline, scripts, scene plans) from the studio. This can&apos;t be undone.
          {approved ? " The draft course and everything written into it stay in Courses." : ""}
        </p>
      </ConfirmDialog>
    </div>
  );
}

/** Per-item buttons: retry a failed item, regenerate with feedback, render its video. */
export function ItemActions({
  jobId,
  item,
  jobStatus,
  renderEnabled,
  size = "small",
}: {
  jobId: string;
  item: StudioItem;
  jobStatus: JobStatus;
  renderEnabled: boolean;
  size?: "small" | "normal";
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [regenOpen, setRegenOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const btn = size === "small" ? BTN_SMALL : BTN_SECONDARY;

  async function run(name: string, fn: () => Promise<ActionResult>, success: string) {
    setBusy(name);
    const r = await fn();
    setBusy(null);
    if (!toast.fromResult(r, success)) return;
    setRegenOpen(false);
    setFeedback("");
    router.refresh();
  }

  const active = jobStatus !== "cancelled";
  const canRetry = active && item.status === "failed";
  // Editor actions (fill, improve, video) are re-run from the lesson's AI panel in the course editor.
  const canRegen = active && item.status === "done" && (item.mode ?? "create") === "create";
  const canRender =
    active && item.kind === "lesson" && item.status === "done" && item.has_script && item.render_status !== "queued" && item.render_status !== "rendering";

  if (!canRetry && !canRegen && !canRender) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {canRetry && (
        <button type="button" className={btn} disabled={busy !== null} onClick={() => run("retry", () => retryItemAction(jobId, item.id), "Queued again.")}>
          {busy === "retry" ? "Retrying…" : "Retry"}
        </button>
      )}
      {canRegen && (
        <button type="button" className={btn} disabled={busy !== null} onClick={() => setRegenOpen(true)}>
          <SparkleIcon className="h-3.5 w-3.5" /> Regenerate
        </button>
      )}
      {canRender && (
        <button
          type="button"
          className={btn}
          disabled={busy !== null || !renderEnabled}
          title={renderEnabled ? undefined : "Video rendering is off in Studio settings"}
          onClick={() => run("render", () => renderItemAction(jobId, item.id), "Video render started.")}
        >
          <PlayCircleIcon className="h-3.5 w-3.5" />
          {busy === "render" ? "Starting…" : item.render_status === "done" || item.render_status === "outdated" ? "Re-render" : "Render"}
        </button>
      )}

      <ConfirmDialog
        open={regenOpen}
        title={`Regenerate “${item.title}”`}
        confirmLabel="Regenerate"
        pendingLabel="Queuing…"
        pending={busy === "regen"}
        onConfirm={() => run("regen", () => regenerateItemAction(jobId, item.id, feedback), "Queued to be written again.")}
        onCancel={() => setRegenOpen(false)}
      >
        <p>
          The AI writes this {item.kind} again from the start
          {item.kind === "lesson" ? " (script, review, scene plan, reading text and quiz)" : " (lab guide and review)"} and
          updates it in the course. It costs about the same as the first time
          {item.render_status === "done" ? "; render the video again afterwards" : ""}.
        </p>
        <label className="flex flex-col gap-1 text-foreground">
          <span className="font-medium">What should change? (optional)</span>
          <textarea
            className={`${INPUT} min-h-28`}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            maxLength={2000}
            placeholder="e.g. Use a real-world example from banking; shorter intro; explain pods before deployments."
          />
        </label>
      </ConfirmDialog>
    </div>
  );
}
