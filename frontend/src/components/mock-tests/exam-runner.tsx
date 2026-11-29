"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  saveAnswerAction,
  saveReadinessAnswerAction,
  submitAttemptAction,
  submitReadinessAction,
} from "@/app/mock-tests/actions";
import { miniMarkdown } from "@/lib/mini-markdown";
import type { MockAttempt } from "@/lib/mock-tests";

const LETTERS = "ABCDEFGHIJ";

function fmt(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * A timed, full-length mock exam. Every answer and flag is saved to the
 * server as it changes (so a refresh or a dropped connection loses
 * nothing); the clock is the server's deadline, corrected for this
 * device's clock skew. At zero the exam is submitted automatically.
 */
/** What the exam screen needs; a readiness check passes the same shape. */
export type RunnerAttempt = Pick<
  MockAttempt,
  "id" | "exam_title" | "exam_code" | "certification_slug" | "deadline_at" | "server_now" | "answers" | "flagged" | "questions"
>;

/** `kind="readiness"`: the free 15-question check (its own save/submit and
 * result page; no "flag for review", since the check doesn't store flags). */
export function ExamRunner({ attempt, kind = "exam" }: { attempt: RunnerAttempt; kind?: "exam" | "readiness" }) {
  const save = kind === "readiness" ? saveReadinessAnswerAction : saveAnswerAction;
  const finish = kind === "readiness" ? submitReadinessAction : submitAttemptAction;
  const resultPath = kind === "readiness" ? `/mock-tests/readiness/${attempt.id}` : `/mock-tests/result/${attempt.id}`;
  const canFlag = kind !== "readiness";
  const router = useRouter();
  const questions = attempt.questions ?? [];
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number[]>>(attempt.answers);
  const [flagged, setFlagged] = useState<Set<string>>(new Set(attempt.flagged));
  const [view, setView] = useState<"question" | "review">("question");
  const [navOpen, setNavOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Server time minus device time, measured once on load.
  const [skew] = useState(() => new Date(attempt.server_now).getTime() - Date.now());
  const deadline = new Date(attempt.deadline_at).getTime();
  const [remaining, setRemaining] = useState(() => deadline - (Date.now() + skew));

  const unsaved = useRef(new Map<string, { selected?: number[]; flagged?: boolean }>());

  const flush = useCallback(async () => {
    const batch = [...unsaved.current.entries()];
    unsaved.current.clear();
    for (const [questionId, payload] of batch) {
      setPending((n) => n + 1);
      const result = await save(attempt.id, { question_id: questionId, ...payload });
      setPending((n) => n - 1);
      if (!result.ok) {
        // Keep it for the next retry (merged with anything newer).
        unsaved.current.set(questionId, { ...payload, ...unsaved.current.get(questionId) });
        setSaveError(result.error);
      } else {
        setSaveError(null);
      }
    }
  }, [attempt.id, save]);

  function queue(questionId: string, payload: { selected?: number[]; flagged?: boolean }) {
    unsaved.current.set(questionId, { ...unsaved.current.get(questionId), ...payload });
    void flush();
  }

  const submit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    await flush();
    const result = await finish(attempt.id, attempt.certification_slug);
    if (result.ok) {
      router.replace(resultPath);
    } else {
      setSubmitError(result.error);
      setSubmitting(false);
    }
  }, [attempt.certification_slug, attempt.id, finish, flush, resultPath, router, submitting]);

  // Clock, plus a retry for anything that failed to save.
  const autoSubmitted = useRef(false);
  useEffect(() => {
    const tick = setInterval(() => {
      const left = deadline - (Date.now() + skew);
      setRemaining(left);
      if (left <= 0 && !autoSubmitted.current) {
        autoSubmitted.current = true;
        void submit();
      }
    }, 1000);
    const retry = setInterval(() => {
      if (unsaved.current.size > 0) void flush();
    }, 10_000);
    return () => {
      clearInterval(tick);
      clearInterval(retry);
    };
  }, [deadline, skew, submit, flush]);

  const question = questions[index];
  const selected = useMemo(() => answers[question?.id] ?? [], [answers, question]);

  function choose(option: number) {
    if (!question) return;
    let next: number[];
    if (question.type === "single") {
      next = [option];
    } else if (selected.includes(option)) {
      next = selected.filter((i) => i !== option);
    } else {
      // Can't pick more than the question asks for: the oldest pick drops off.
      next = [...selected, option].slice(-question.choose);
    }
    next.sort((a, b) => a - b);
    setAnswers((prev) => ({ ...prev, [question.id]: next }));
    queue(question.id, { selected: next });
  }

  function toggleFlag(questionId: string) {
    const isFlagged = !flagged.has(questionId);
    setFlagged((prev) => {
      const next = new Set(prev);
      if (isFlagged) next.add(questionId);
      else next.delete(questionId);
      return next;
    });
    queue(questionId, { flagged: isFlagged });
  }

  function goTo(i: number) {
    setIndex(Math.max(0, Math.min(questions.length - 1, i)));
    setView("question");
    setNavOpen(false);
    window.scrollTo({ top: 0 });
  }

  // Keyboard: ←/→ to move, A–E or 1–5 to pick.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (view !== "question" || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "ArrowRight") goTo(index + 1);
      else if (e.key === "ArrowLeft") goTo(index - 1);
      else if (question) {
        const k = e.key.toUpperCase();
        const byLetter = LETTERS.indexOf(k);
        const byNumber = /^[1-9]$/.test(k) ? Number(k) - 1 : -1;
        const pick = byLetter >= 0 && k.length === 1 ? byLetter : byNumber;
        if (pick >= 0 && pick < question.options.length) choose(pick);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const answeredCount = questions.filter((q) => (answers[q.id] ?? []).length > 0).length;
  const lowTime = remaining < 5 * 60 * 1000;

  const navigator = (
    <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-5">
      {questions.map((q, i) => {
        const answered = (answers[q.id] ?? []).length > 0;
        const isFlagged = flagged.has(q.id);
        const current = i === index && view === "question";
        return (
          <button
            key={q.id}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Question ${i + 1}${answered ? ", answered" : ", not answered"}${isFlagged ? ", flagged" : ""}`}
            aria-current={current ? "step" : undefined}
            className={`relative flex h-9 items-center justify-center rounded-md border text-xs font-semibold ${
              current
                ? "border-accent bg-accent text-accent-foreground"
                : answered
                  ? "border-accent/40 bg-accent/15 text-foreground"
                  : "border-border bg-background text-muted"
            }`}
          >
            {i + 1}
            {isFlagged && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-surface" />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Exam bar */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{attempt.exam_title}</p>
            <p className="text-xs text-muted">
              {attempt.exam_code} · {answeredCount}/{questions.length} answered ·{" "}
              {saveError ? (
                <span className="text-red-600">Not saved, retrying…</span>
              ) : pending > 0 ? (
                "Saving…"
              ) : (
                "All answers saved"
              )}
            </p>
          </div>
          <div
            role="timer"
            aria-live="off"
            aria-label="Time remaining"
            className={`rounded-lg px-3 py-1.5 font-mono text-base font-bold tabular-nums ${
              lowTime ? "bg-red-500/15 text-red-600 dark:text-red-400" : "bg-background text-foreground"
            }`}
          >
            {fmt(remaining)}
          </div>
          <button
            type="button"
            onClick={() => setView(view === "review" ? "question" : "review")}
            className="hidden min-h-10 rounded-lg border border-border px-3 text-sm font-semibold text-foreground hover:bg-background sm:inline-flex sm:items-center"
          >
            {view === "review" ? "Back to questions" : "Review & submit"}
          </button>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[1fr_260px]">
        <main className="min-w-0">
          {view === "question" && question && (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-muted">
                  Question {index + 1} of {questions.length}
                </p>
                {canFlag && (
                <button
                  type="button"
                  onClick={() => toggleFlag(question.id)}
                  aria-pressed={flagged.has(question.id)}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium ${
                    flagged.has(question.id)
                      ? "border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "border-border text-muted hover:text-foreground"
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill={flagged.has(question.id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                    <path d="M4 22V4M4 4h13l-2 4 2 4H4" strokeLinejoin="round" />
                  </svg>
                  {flagged.has(question.id) ? "Flagged" : "Flag for review"}
                </button>
                )}
              </div>

              <div
                className="prose prose-sm max-w-none text-[15px] leading-relaxed dark:prose-invert prose-code:before:content-none prose-code:after:content-none"
                dangerouslySetInnerHTML={{ __html: miniMarkdown(question.prompt) }}
              />
              {question.type === "multiple" && (
                <p className="text-sm font-semibold text-accent">
                  Choose {question.choose}. ({selected.length}/{question.choose} selected)
                </p>
              )}

              <fieldset className="flex flex-col gap-2.5">
                <legend className="sr-only">Answer options</legend>
                {question.options.map((option, i) => {
                  const isOn = selected.includes(i);
                  return (
                    <label
                      key={i}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-[15px] transition-colors ${
                        isOn ? "border-accent bg-accent/10" : "border-border bg-surface hover:border-accent/50"
                      }`}
                    >
                      <input
                        type={question.type === "single" ? "radio" : "checkbox"}
                        name={`q-${question.id}`}
                        checked={isOn}
                        onChange={() => choose(i)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
                      />
                      <span className="font-semibold text-muted">{LETTERS[i]}.</span>
                      <span
                        className="min-w-0 flex-1 [&_code]:rounded [&_code]:bg-background [&_code]:px-1 [&_p]:m-0"
                        dangerouslySetInnerHTML={{ __html: miniMarkdown(option) }}
                      />
                    </label>
                  );
                })}
              </fieldset>

              <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => goTo(index - 1)}
                  disabled={index === 0}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground disabled:opacity-40"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  onClick={() => setNavOpen((o) => !o)}
                  className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted lg:hidden"
                  aria-expanded={navOpen}
                >
                  All questions
                </button>
                {index < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => goTo(index + 1)}
                    className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
                  >
                    Next →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setView("review")}
                    className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
                  >
                    Review & submit
                  </button>
                )}
              </div>
              {navOpen && (
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 lg:hidden">
                  {navigator}
                  <button
                    type="button"
                    onClick={() => setView("review")}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
                  >
                    Review & submit
                  </button>
                </div>
              )}
            </div>
          )}

          {view === "review" && (
            <div className="flex flex-col gap-5">
              <h1 className="text-xl font-bold text-foreground">Review your answers</h1>
              <div className={`grid ${canFlag ? "grid-cols-3" : "grid-cols-2"} gap-3 text-center`}>
                <div className="rounded-xl border border-border bg-surface p-3">
                  <p className="text-2xl font-bold text-foreground">{answeredCount}</p>
                  <p className="text-xs text-muted">Answered</p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-3">
                  <p className="text-2xl font-bold text-foreground">{questions.length - answeredCount}</p>
                  <p className="text-xs text-muted">Not answered</p>
                </div>
                {canFlag && (
                  <div className="rounded-xl border border-border bg-surface p-3">
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{flagged.size}</p>
                    <p className="text-xs text-muted">Flagged</p>
                  </div>
                )}
              </div>

              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
                {questions.map((q, i) => {
                  const picked = answers[q.id] ?? [];
                  return (
                    <li key={q.id}>
                      <button
                        type="button"
                        onClick={() => goTo(i)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-background"
                      >
                        <span className="w-8 shrink-0 font-semibold text-muted">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate text-foreground">
                          {q.prompt.replace(/[`*#>\[\]]/g, "").slice(0, 120)}
                        </span>
                        {flagged.has(q.id) && (
                          <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                            Flagged
                          </span>
                        )}
                        <span className={`w-14 shrink-0 text-right text-xs font-semibold ${picked.length ? "text-foreground" : "text-red-600"}`}>
                          {picked.length ? picked.map((p) => LETTERS[p]).join(", ") : "—"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-col gap-2 rounded-xl border border-accent/30 bg-accent/5 p-4">
                <p className="text-sm text-foreground">
                  {questions.length - answeredCount > 0
                    ? `You have ${questions.length - answeredCount} unanswered question(s). Unanswered questions count as wrong.`
                    : "All questions answered."}{" "}
                  Once you submit, you can&apos;t change your answers.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Submit your exam now? You can't change answers afterwards.")) void submit();
                    }}
                    disabled={submitting}
                    className="inline-flex min-h-11 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-70"
                  >
                    {submitting ? "Submitting…" : "Submit exam"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("question")}
                    className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground"
                  >
                    Keep working
                  </button>
                </div>
                {submitError && <p role="alert" className="text-sm text-red-600">{submitError}</p>}
              </div>
            </div>
          )}
        </main>

        <aside className="hidden lg:block">
          <div className="sticky top-20 flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <p className="text-sm font-semibold text-foreground">Questions</p>
            {navigator}
            <div className="flex flex-col gap-1 text-xs text-muted">
              <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-accent/30" /> Answered</span>
              {canFlag && <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-amber-500" /> Flagged</span>}
            </div>
            <button
              type="button"
              onClick={() => setView("review")}
              className="mt-1 inline-flex min-h-10 items-center justify-center rounded-lg bg-accent text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
            >
              Review & submit
            </button>
            <Link href={`/mock-tests/${attempt.certification_slug}`} className="text-center text-xs text-muted hover:text-foreground">
              Leave (the timer keeps running)
            </Link>
          </div>
        </aside>
      </div>
      {submitting && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-background/80 text-sm font-semibold text-foreground">
          Submitting and scoring your exam…
        </div>
      )}
    </div>
  );
}
