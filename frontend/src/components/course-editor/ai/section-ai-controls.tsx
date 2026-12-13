"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { regenerateOutlineAction } from "@/app/admin/course-studio/actions";
import { courseJobsControlAction, startSectionJobAction } from "@/app/instructor/courses/ai-actions";
import { ConfirmDialog } from "@/components/admin/course-studio/confirm-dialog";
import { BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, INPUT } from "@/components/admin/course-studio/ui";
import { SparkleIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";

/** Add section with AI: the brief. The AI drafts a one-section outline next. */
export function SectionBriefForm({ courseId }: { courseId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [brief, setBrief] = useState("");
  const [lessons, setLessons] = useState(4);
  const [includeLab, setIncludeLab] = useState(false);
  const [minutes, setMinutes] = useState(8);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = brief.trim().length >= 3 && lessons >= 2 && lessons <= 12 && minutes >= 3 && minutes <= 20;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    const r = await startSectionJobAction(courseId, { brief: brief.trim(), lessons, include_lab: includeLab, minutes });
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    toast.success("The AI is drafting the section outline.");
    setBrief("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex min-w-0 flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">What should the section cover?</span>
        <textarea
          className={`${INPUT} min-h-24`}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          required
          minLength={3}
          maxLength={500}
          placeholder="e.g. Monitoring a Kubernetes cluster with Prometheus and Grafana, ending with alerting."
        />
        <span className="flex justify-between gap-2 text-xs text-muted">
          <span>The AI sees the course&apos;s existing sections and lessons, so it won&apos;t repeat them.</span>
          <span className="shrink-0 tabular-nums">{brief.length}/500</span>
        </span>
      </label>
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Number of lessons</span>
          <input
            className={INPUT}
            type="number"
            inputMode="numeric"
            min={2}
            max={12}
            value={lessons}
            onChange={(e) => setLessons(Number(e.target.value))}
            required
          />
          <span className="text-xs text-muted">2 to 12.</span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Minutes per lesson</span>
          <input
            className={INPUT}
            type="number"
            inputMode="numeric"
            min={3}
            max={20}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            required
          />
          <span className="text-xs text-muted">Video length, 3 to 20.</span>
        </label>
      </div>
      <label className="flex min-h-10 cursor-pointer items-start gap-3 rounded-md border border-border bg-background px-3 py-2.5 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
          checked={includeLab}
          onChange={(e) => setIncludeLab(e.target.checked)}
        />
        <span>
          <span className="block font-medium">Include a hands-on lab</span>
          <span className="block text-xs text-muted">One of the lessons becomes a lab with a step-by-step guide.</span>
        </span>
      </label>
      {error && (
        <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button type="submit" disabled={busy || !valid} className={`${BTN_PRIMARY} sm:w-fit`}>
          <SparkleIcon className="h-4 w-4" />
          {busy ? "Starting…" : "Draft the outline"}
        </button>
        <span className="text-xs text-muted">About a minute and a few rupees. You approve it before any lesson is written.</span>
      </div>
    </form>
  );
}

/** Cancel a section job, or (failed before approval) ask for the outline again. */
export function SectionJobControls({ courseId, jobId, canRetry }: { courseId: string; jobId: string; canRetry: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<null | "retry" | "cancel">(null);
  const [confirm, setConfirm] = useState(false);

  async function retry() {
    setBusy("retry");
    const r = await regenerateOutlineAction(jobId, "");
    setBusy(null);
    if (toast.fromResult(r, "Writing the outline again.")) router.refresh();
  }

  async function cancel() {
    setBusy("cancel");
    const r = await courseJobsControlAction(courseId, [jobId], "cancel");
    setBusy(null);
    if (!toast.fromResult(r, "Section outline discarded.")) return;
    setConfirm(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {canRetry && (
        <button type="button" className={BTN_PRIMARY} disabled={busy !== null} onClick={retry}>
          <SparkleIcon className="h-4 w-4" /> {busy === "retry" ? "Starting…" : "Write the outline again"}
        </button>
      )}
      <button type="button" className={canRetry ? BTN_SECONDARY : BTN_DANGER} disabled={busy !== null} onClick={() => setConfirm(true)}>
        Discard
      </button>
      <ConfirmDialog
        open={confirm}
        title="Discard this section outline?"
        tone="danger"
        confirmLabel="Discard"
        pendingLabel="Discarding…"
        pending={busy === "cancel"}
        onConfirm={cancel}
        onCancel={() => setConfirm(false)}
      >
        <p>No section or lesson has been created from it yet. What was spent on the outline isn&apos;t refunded.</p>
      </ConfirmDialog>
    </div>
  );
}
