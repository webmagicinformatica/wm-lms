"use client";

import { useState } from "react";

import { askTutorAction } from "@/app/mock-tests/actions";
import { miniMarkdown } from "@/lib/mini-markdown";
import type { MockTutorState } from "@/lib/mock-tests";
import { LockIcon, SparkleIcon } from "@/components/ui/icons";

/**
 * "Ask the AI tutor" under one reviewed question of a full exam. Members
 * get an explanation of why the right answer is right and why theirs was
 * wrong (saved, so asking again costs nothing). Learners without Premium
 * see a locked button and one line; no AI call is made for them.
 */
export function TutorButton({
  attemptId,
  questionId,
  state,
}: {
  attemptId: string;
  questionId: string;
  state: MockTutorState;
}) {
  const saved = state.status === "available" ? (state.answers[questionId] ?? null) : null;
  const [answer, setAnswer] = useState<string | null>(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<number | null>(null);

  if (state.status === "unavailable") return null;

  if (state.status === "locked") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border pt-3">
        <button
          type="button"
          disabled
          aria-describedby={`tutor-locked-${questionId}`}
          className="inline-flex min-h-10 cursor-not-allowed items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-semibold text-muted"
        >
          <LockIcon className="h-4 w-4" /> Ask the AI tutor
        </button>
        <p id={`tutor-locked-${questionId}`} className="min-w-0 flex-1 text-xs text-muted">
          Premium members get a step-by-step explanation of their mistake, any time.
        </p>
      </div>
    );
  }

  async function ask() {
    setBusy(true);
    setError(null);
    const result = await askTutorAction(attemptId, questionId);
    setBusy(false);
    if (result.ok) {
      setAnswer(result.data.answer);
      setLeft(result.data.remaining_today);
    } else {
      setError(result.error);
    }
  }

  if (answer) {
    return (
      <div className="flex flex-col gap-2 rounded-xl border border-accent/30 bg-accent/5 p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
          <SparkleIcon className="h-4 w-4" /> AI tutor
        </p>
        <div
          className="prose prose-sm max-w-none dark:prose-invert prose-code:before:content-none prose-code:after:content-none"
          dangerouslySetInnerHTML={{ __html: miniMarkdown(answer) }}
        />
        <p className="text-[11px] text-muted">
          AI explanations can be wrong; the marked answer and the official docs are the reference.
          {left !== null && ` · ${left} tutor question${left === 1 ? "" : "s"} left today`}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border pt-3">
      <button
        type="button"
        onClick={ask}
        disabled={busy}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-accent/50 bg-accent/10 px-3 text-sm font-semibold text-foreground hover:bg-accent/20 disabled:opacity-70"
      >
        <SparkleIcon className="h-4 w-4 text-accent" />
        {busy ? "Thinking…" : "Ask the AI tutor"}
      </button>
      {!error && <span className="text-xs text-muted">Why this answer is right, and what tripped you up</span>}
      {error && (
        <p role="alert" className="min-w-0 flex-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
