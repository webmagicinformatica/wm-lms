"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { renderItemAction, retryItemAction } from "@/app/admin/course-studio/actions";
import { lessonAIAction, lessonProposalAction } from "@/app/instructor/courses/ai-actions";
import { ConfirmDialog } from "@/components/admin/course-studio/confirm-dialog";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, Spinner } from "@/components/admin/course-studio/ui";
import { TextLesson } from "@/components/lesson-viewer/text-lesson";
import { BookOpenIcon, ExternalLinkIcon, PencilIcon, PlayCircleIcon, SparkleIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action-result";
import {
  MODE_ACTION,
  MODE_LABEL,
  RENDER_STATUS,
  formatSeconds,
  inr,
  num,
  stepLabel,
  type LessonAI,
  type LessonAIAction,
  type LessonProposal,
  type Money,
} from "@/lib/course-studio";

const BOX = "flex flex-col gap-2 rounded-lg border px-3 py-2.5 text-sm";

const DIALOG: Record<
  LessonAIAction,
  { title: string; confirm: string; noteLabel: string; placeholder: string; text: string }
> = {
  write: {
    title: "Write this lesson with AI?",
    confirm: "Write with AI",
    noteLabel: "Anything the AI should cover? (optional)",
    placeholder: "e.g. Use a real-world banking example; end with a short checklist.",
    text: "The AI writes a narration script, reviews it, plans the scenes, then writes the reading text and a short quiz, using the course, this section and the lessons around it as context. The text is saved into this lesson when it's done.",
  },
  improve: {
    title: "Improve this lesson with AI?",
    confirm: "Suggest improvements",
    noteLabel: "What should change? (optional)",
    placeholder: "e.g. Simpler wording for beginners, add a worked example, fix the order of the steps.",
    text: "The AI rewrites the lesson text. Nothing changes until you compare the two versions and press Keep.",
  },
  video: {
    title: "Make a video from this lesson?",
    confirm: "Make video",
    noteLabel: "Notes for the narration (optional)",
    placeholder: "e.g. Keep it under 6 minutes; show the commands on screen.",
    text: "The AI writes a narration script from this lesson's text, reviews it and plans the scenes, then the video is rendered. The lesson text stays as it is.",
  },
};

/**
 * The lesson pane's AI panel (admin, studio on): Write with AI for an empty
 * lesson, Improve with a note (a proposal to Keep or Discard), Make video /
 * Re-render, the item's status, error and retry, and a link to its script,
 * review notes and scene plan. The editor page refreshes itself while the
 * item works, so the status here updates on its own.
 */
export function LessonAIPanel({
  courseId,
  lessonId,
  ai,
  proposal,
  isEmpty,
  hasVideo,
  renderEnabled,
  estimate,
  paused = false,
}: {
  courseId: string;
  lessonId: string;
  ai: LessonAI | null;
  /** Loaded by the page when `ai.has_proposal`; null if it couldn't be read. */
  proposal: LessonProposal | null;
  isEmpty: boolean;
  hasVideo: boolean;
  renderEnabled: boolean;
  estimate: Record<LessonAIAction, Money>;
  /** The lesson's AI job was paused by an admin: lesson actions are refused until it is resumed. */
  paused?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [dialog, setDialog] = useState<LessonAIAction | "keep" | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const working = ai?.status === "queued" || ai?.status === "running";
  const isLab = ai?.kind === "lab";
  const rendering = ai?.render_status === "queued" || ai?.render_status === "rendering";
  const reviewing = Boolean(ai?.has_proposal);
  const locked = working || reviewing || paused;
  const videoExists = hasVideo || ai?.render_status === "done" || ai?.render_status === "outdated";

  async function run(name: string, fn: () => Promise<ActionResult<unknown>>, success: string) {
    setBusy(name);
    const r = await fn();
    setBusy(null);
    if (!toast.fromResult(r, success)) return;
    setDialog(null);
    setNote("");
    router.refresh();
  }

  function start(action: LessonAIAction) {
    const success = {
      write: "Queued. The AI is writing this lesson.",
      improve: "Queued. The proposal shows here when it's ready.",
      video: renderEnabled ? "Queued. The video renders after the script and scene plan." : "Queued. The script and scene plan are being written.",
    }[action];
    return run(action, () => lessonAIAction(courseId, lessonId, action, note), success);
  }

  const status = (() => {
    if (!ai) return null;
    if (working) {
      const step = stepLabel(ai.step);
      return (
        <div className={`${BOX} border-accent/40 bg-accent/5`}>
          <p className="flex items-center gap-2 font-medium">
            <Spinner className="h-4 w-4" />
            {ai.status === "queued" ? `Queued: ${MODE_LABEL[ai.mode].toLowerCase()}` : `${MODE_LABEL[ai.mode]}…`}
          </p>
          {ai.status === "running" && step && <p className="text-xs text-muted">Now: {step}</p>}
          {ai.status === "queued" && <p className="text-xs text-muted">It starts when the items ahead of it are done.</p>}
        </div>
      );
    }
    if (ai.status === "failed") {
      return (
        <div className={`${BOX} border-danger/30 bg-danger/10 text-danger`} role="alert">
          <p className="font-medium">{MODE_LABEL[ai.mode]} failed{ai.step ? ` at “${stepLabel(ai.step)}”` : ""}.</p>
          {ai.error && <p className="break-words text-xs">{ai.error}</p>}
          <div>
            <button
              type="button"
              className={`${BTN_SECONDARY} text-foreground`}
              disabled={busy !== null}
              onClick={() =>
                run(
                  "retry",
                  async () => {
                    // Retry from the failed step; a cancelled or stopped job refuses that, so
                    // start the same action again (the backend moves it to the editor job).
                    const r = await retryItemAction(ai.job_id, ai.item_id);
                    return r.ok ? r : lessonAIAction(courseId, lessonId, MODE_ACTION[ai.mode]);
                  },
                  "Queued again.",
                )
              }
            >
              {busy === "retry" ? "Retrying…" : "Retry"}
            </button>
          </div>
        </div>
      );
    }
    return null;
  })();

  const render = ai && ai.render_status !== "none" ? RENDER_STATUS[ai.render_status] : null;
  const seconds = formatSeconds(ai?.video_seconds);
  // With rendering not set up, the video action finishes with render_status "none" and a note in
  // render_error: information, not a failure (only render_status "failed" is an error).
  const renderNote = ai && ai.render_status === "none" && ai.status === "done" ? ai.render_error : null;

  return (
    <section aria-labelledby={`ai-panel-${lessonId}`} className="flex min-w-0 flex-col gap-3 rounded-lg border border-accent/40 bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 id={`ai-panel-${lessonId}`} className="flex items-center gap-2 text-sm font-semibold">
          <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/15">
            <SparkleIcon className="h-4 w-4" />
          </span>
          AI
        </h3>
        {ai && num(ai.cost_inr) > 0 && <span className="text-xs tabular-nums text-muted">Spent on this lesson {inr(ai.cost_inr)}</span>}
      </div>

      <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
        {status}
        {render && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={render.className}>
              {rendering && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
              {render.label}
              {ai?.render_status === "done" && seconds ? ` · ${seconds}` : ""}
            </span>
            {rendering && ai?.render_run_url && (
              <a href={ai.render_run_url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 text-accent hover:text-accent-hover">
                Watch the render <ExternalLinkIcon className="h-3 w-3" />
              </a>
            )}
            {ai?.render_status === "outdated" && <span className="text-muted">The script changed; the old video plays until a new one is rendered.</span>}
          </div>
        )}
        {ai?.render_status === "failed" && (
          <div className={`${BOX} border-danger/30 bg-danger/10 text-danger`} role="alert">
            <p className="break-words">Video render failed{ai.render_error ? `: ${ai.render_error}` : "."}</p>
            <div>
              <button
                type="button"
                className={`${BTN_SECONDARY} text-foreground`}
                disabled={busy !== null || !renderEnabled || working}
                onClick={() => run("render", () => renderItemAction(ai.job_id, ai.item_id), "Video render started.")}
              >
                {busy === "render" ? "Starting…" : "Render again"}
              </button>
            </div>
          </div>
        )}
        {renderNote && (
          <p className="rounded-md border border-border bg-background px-3 py-2 text-xs text-muted">
            <span className="break-words">{renderNote}</span>{" "}
            <Link href="/admin/course-studio/settings#render" className="text-accent underline hover:text-accent-hover">
              Set it up in Settings
            </Link>
            .
          </p>
        )}
      </div>

      {reviewing && (
        <ProposalReview
          proposal={proposal}
          busy={busy}
          onKeep={() => setDialog("keep")}
          onDiscard={() => run("discard", () => lessonProposalAction(courseId, lessonId, "discard"), "Proposal discarded. The lesson is unchanged.")}
        />
      )}

      {!reviewing && (
        <>
          {!ai && (
            <p className="text-sm text-muted">
              {isEmpty
                ? "This lesson is empty. The AI can write it from the course, this section and the lessons around it."
                : "Ask the AI to improve the text, or to turn it into a narrated video."}
            </p>
          )}
          <div className="grid grid-cols-1 gap-2 min-[420px]:flex min-[420px]:flex-wrap">
            {isEmpty ? (
              <button type="button" className={BTN_PRIMARY} disabled={locked || busy !== null} onClick={() => setDialog("write")}>
                <SparkleIcon className="h-4 w-4" /> Write with AI
              </button>
            ) : (
              <button type="button" className={BTN_SECONDARY} disabled={locked || busy !== null} onClick={() => setDialog("improve")}>
                <PencilIcon className="h-4 w-4" /> Improve
              </button>
            )}
            {!isLab && (
            <button
              type="button"
              className={BTN_SECONDARY}
              disabled={locked || rendering || isEmpty || busy !== null}
              onClick={() => setDialog("video")}
              aria-describedby={isEmpty ? `ai-video-hint-${lessonId}` : undefined}
            >
              <PlayCircleIcon className="h-4 w-4" /> {videoExists ? "Re-render video" : "Make video"}
            </button>
            )}
          </div>
          {isEmpty ? (
            <p id={`ai-video-hint-${lessonId}`} className="text-xs text-muted">
              A video is made from the lesson&apos;s text, so write the lesson first.
            </p>
          ) : (
            !renderEnabled && (
              <p className="text-xs text-muted">
                Make video writes the script and scene plan; videos need rendering set up in{" "}
                <Link href="/admin/course-studio/settings#render" className="text-accent underline hover:text-accent-hover">
                  Settings
                </Link>
                .
              </p>
            )
          )}
          {working && !paused && <p className="text-xs text-muted">The other AI actions open again when this one finishes.</p>}
          {paused && (
            <p className="text-xs text-warning">AI work on this lesson is paused. Resume it from the AI banner above the curriculum first.</p>
          )}
        </>
      )}

      {ai && (
        <Link
          href={`/admin/course-studio/${ai.job_id}/items/${ai.item_id}`}
          className="inline-flex min-h-10 w-fit items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover"
        >
          <BookOpenIcon className="h-4 w-4" /> Script, review notes and scene plan
        </Link>
      )}

      {(["write", "improve", "video"] as const).map((action) => {
        const d = DIALOG[action];
        return (
          <ConfirmDialog
            key={action}
            open={dialog === action}
            title={action === "video" && videoExists ? "Make a new video for this lesson?" : d.title}
            confirmLabel={action === "video" && videoExists ? "Make a new video" : d.confirm}
            pendingLabel="Queuing…"
            pending={busy === action}
            onConfirm={() => start(action)}
            onCancel={() => {
              setDialog(null);
              setNote("");
            }}
          >
            <p>{d.text}</p>
            {action === "video" && videoExists && (
              <p role="note" className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-warning">
                <strong className="font-semibold">This lesson already has a video.</strong> The new video replaces it once it has
                rendered. Until then learners keep seeing the current one.
              </p>
            )}
            {action === "video" && !renderEnabled && (
              <p className="text-xs">
                Video rendering is off, so only the script and scene plan are written now. Set rendering up in Settings to make
                the video.
              </p>
            )}
            <label className="flex flex-col gap-1 text-foreground">
              <span className="font-medium">{d.noteLabel}</span>
              <textarea
                className={`${INPUT} min-h-24`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={2000}
                placeholder={d.placeholder}
              />
            </label>
            <p className="rounded-md border border-border bg-background px-3 py-2 text-foreground">
              Estimated cost: about <strong className="tabular-nums">{inr(estimate[action])}</strong> of Azure credit.
              {action === "video" && <span className="block text-xs text-muted">The render itself runs on GitHub Actions at no cost.</span>}
            </p>
          </ConfirmDialog>
        );
      })}

      <ConfirmDialog
        open={dialog === "keep"}
        title="Replace the lesson text with the AI version?"
        confirmLabel="Keep the AI version"
        pendingLabel="Saving…"
        pending={busy === "keep"}
        onConfirm={() => run("keep", () => lessonProposalAction(courseId, lessonId, "keep"), "Saved. The lesson now has the AI version.")}
        onCancel={() => setDialog(null)}
      >
        <p>
          The lesson&apos;s reading text is replaced with the AI version straight away, in every course that uses this lesson. Its
          video, quiz and resources stay as they are.
        </p>
      </ConfirmDialog>
    </section>
  );
}

/** Improve's proposal next to the current text (stacked on narrow screens), with Keep / Discard. */
function ProposalReview({
  proposal,
  busy,
  onKeep,
  onDiscard,
}: {
  proposal: LessonProposal | null;
  busy: string | null;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className={`${BOX} border-warning/40 bg-warning/10`}>
        <p className="font-medium text-foreground">The AI&apos;s version is ready. Nothing has changed yet.</p>
        {proposal?.notes && <p className="whitespace-pre-line break-words text-xs text-muted">{proposal.notes}</p>}
      </div>
      {proposal ? (
        <div className="grid min-w-0 grid-cols-1 gap-3 2xl:grid-cols-2">
          <ProposalColumn label="AI version" tone="accent" html={proposal.html} />
          <ProposalColumn label="Current" tone="muted" html={proposal.current_html} />
        </div>
      ) : (
        <p className="text-sm text-muted">The proposal couldn&apos;t be loaded. Reload the page to try again.</p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <button type="button" className={BTN_PRIMARY} disabled={busy !== null || !proposal} onClick={onKeep}>
          Keep
        </button>
        <button type="button" className={BTN_SECONDARY} disabled={busy !== null} onClick={onDiscard}>
          {busy === "discard" ? "Discarding…" : "Discard"}
        </button>
      </div>
    </div>
  );
}

function ProposalColumn({ label, tone, html }: { label: string; tone: "accent" | "muted"; html: string }) {
  return (
    <figure className="flex min-w-0 flex-col gap-1.5">
      <figcaption className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${tone === "accent" ? "bg-accent" : "bg-border"}`} />
        {label}
      </figcaption>
      <div
        tabIndex={0}
        role="region"
        aria-label={`${label} of the lesson text`}
        className={`max-h-[28rem] min-w-0 overflow-auto rounded-lg border bg-background p-4 focus-visible:outline-2 focus-visible:outline-accent ${
          tone === "accent" ? "border-accent/50" : "border-border"
        }`}
      >
        {html.trim() ? <TextLesson html={html} /> : <p className="text-sm text-muted">No text.</p>}
      </div>
    </figure>
  );
}
