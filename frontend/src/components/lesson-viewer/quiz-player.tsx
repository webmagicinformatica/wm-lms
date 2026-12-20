"use client";

import { useEffect, useEffectEvent, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  MatchData,
  McqData,
  QuizAttempt,
  QuizPublic,
  QuizQuestionPublic,
  QuizQuestionResult,
  QuizSubmitAnswer,
  QuizSubmitResult,
} from "@/lib/types";
import { formatDuration } from "@/lib/format";
import { CheckCircleIcon, ClockIcon, EyeIcon, EyeOffIcon, TrophyIcon, XCircleIcon } from "@/components/ui/icons";

type AnswerValue = number | boolean | Record<string, string>;
type QuizMode = "exam" | "practice";
type Stage = "start" | "playing" | "result";

const OPTION_KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Mockup button: 44px tall, 10px radius, 14px semibold. */
const btn = `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

/** One answer option (MCQ / true-false): a radio with a letter key. After
 * checking, the right answer and a wrong pick are labelled in words, not
 * only by colour. */
function OptionButton({
  letter,
  label,
  selected,
  correct,
  wrong,
  disabled,
  onSelect,
}: {
  letter: string;
  label: string;
  selected: boolean;
  correct: boolean;
  wrong: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const tone = correct
    ? "border-success bg-success/10"
    : wrong
      ? "border-danger bg-danger/10"
      : selected
        ? "border-accent bg-accent/10"
        : "border-border bg-background hover:border-accent/60";
  const keyTone = correct
    ? "bg-success text-success-foreground"
    : wrong
      ? "bg-danger text-danger-foreground"
      : selected
        ? "bg-accent text-accent-foreground"
        : "bg-foreground/5 text-muted";
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={`flex min-h-14 w-full cursor-pointer items-center gap-3.5 rounded-xl border-2 px-4 py-3.5 text-left text-foreground transition-colors disabled:cursor-default ${tone} ${focusRing}`}
    >
      <span className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg text-[13px] font-bold ${keyTone}`}>
        {letter}
      </span>
      <span className="min-w-0 flex-1 text-[15px] leading-[1.45]">{label}</span>
      {correct && <span className="shrink-0 text-xs font-bold text-success">Correct answer</span>}
      {wrong && <span className="shrink-0 text-xs font-bold text-danger">Your answer</span>}
    </button>
  );
}

function QuestionCard({
  question,
  index,
  value,
  onChange,
  result,
  disabled,
  announce = false,
  anchorId,
  footer,
}: {
  question: QuizQuestionPublic;
  index: number;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
  result?: QuizQuestionResult;
  disabled: boolean;
  /** Announce the verdict to screen readers (practice "Check answer"). */
  announce?: boolean;
  anchorId?: string;
  /** Actions row at the bottom of the card (playing stage). */
  footer?: React.ReactNode;
}) {
  const promptId = useId();
  const cardBorder = result ? (result.correct ? "border-success/50" : "border-danger/50") : "border-border";

  return (
    <div
      id={anchorId}
      className={`flex scroll-mt-24 flex-col gap-[18px] rounded-[14px] border ${cardBorder} bg-surface p-4 sm:p-6`}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={promptId} className="text-lg font-bold leading-[1.45] text-foreground sm:text-xl">
          <span className="text-muted">{index + 1}.</span> {question.prompt}
        </h2>
        {result && (
          <span className="shrink-0">
            {result.correct ? (
              <CheckCircleIcon className="h-5 w-5 text-success" />
            ) : (
              <XCircleIcon className="h-5 w-5 text-danger" />
            )}
            <span className="sr-only">{result.correct ? "Correct" : "Incorrect"}</span>
          </span>
        )}
      </div>

      {(question.type === "MCQ" || question.type === "FILL_BLANK") && (
        <div role="radiogroup" aria-labelledby={promptId} className="flex flex-col gap-2.5">
          {(question.data as McqData).options.map((option, i) => {
            const selected = value === i;
            const isCorrectAnswer = Boolean(result) && result!.correct_answer === i;
            return (
              <OptionButton
                key={i}
                letter={OPTION_KEYS[i] ?? String(i + 1)}
                label={option}
                selected={selected}
                correct={isCorrectAnswer}
                wrong={Boolean(result) && selected && !isCorrectAnswer}
                disabled={disabled}
                onSelect={() => onChange(i)}
              />
            );
          })}
        </div>
      )}

      {question.type === "TRUE_FALSE" && (
        <div role="radiogroup" aria-labelledby={promptId} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {[true, false].map((bool, i) => {
            const selected = value === bool;
            const isCorrectAnswer = Boolean(result) && result!.correct_answer === bool;
            return (
              <OptionButton
                key={String(bool)}
                letter={OPTION_KEYS[i]}
                label={bool ? "True" : "False"}
                selected={selected}
                correct={isCorrectAnswer}
                wrong={Boolean(result) && selected && !isCorrectAnswer}
                disabled={disabled}
                onSelect={() => onChange(bool)}
              />
            );
          })}
        </div>
      )}

      {question.type === "MATCH" && (
        <div className="flex flex-col gap-2">
          {(question.data as MatchData & { lefts?: string[]; rights?: string[] }).lefts?.map((left) => {
            const rights = (question.data as unknown as { rights: string[] }).rights;
            const current = (value as Record<string, string> | undefined)?.[left] ?? "";
            const correctMap = result?.correct_answer as Record<string, string> | undefined;
            const isRowCorrect = correctMap && correctMap[left] === current;
            return (
              <label key={left} className="flex flex-col gap-1.5 text-sm sm:flex-row sm:items-center sm:gap-2">
                <span className="font-medium text-foreground sm:w-1/3 sm:shrink-0 sm:truncate">{left}</span>
                <span className="hidden text-muted sm:inline" aria-hidden="true">
                  &rarr;
                </span>
                <select
                  disabled={disabled}
                  value={current}
                  onChange={(e) => onChange({ ...(value as Record<string, string>), [left]: e.target.value })}
                  className={`min-w-0 flex-1 rounded-md border bg-background px-2 py-2 text-sm text-foreground ${focusRing} ${
                    result ? (isRowCorrect ? "border-success" : "border-danger") : "border-border"
                  }`}
                >
                  <option value="" disabled>
                    Choose...
                  </option>
                  {rights.map((right) => (
                    <option key={right} value={right}>
                      {right}
                    </option>
                  ))}
                </select>
                {result && !isRowCorrect && correctMap && (
                  <span className="shrink-0 text-xs font-medium text-success">Correct: {correctMap[left]}</span>
                )}
              </label>
            );
          })}
        </div>
      )}

      {result && (
        <div
          role={announce ? "status" : undefined}
          className={`flex flex-col gap-1.5 rounded-xl border px-4 py-3.5 text-sm ${
            result.correct ? "border-success/40 bg-success/10" : "border-danger/40 bg-danger/10"
          }`}
        >
          <strong className={result.correct ? "text-success" : "text-danger"}>
            {result.correct ? "Correct" : "Not quite"}
          </strong>
          {result.explanation && (
            <p className="leading-relaxed text-foreground">
              <span className="font-medium">Explanation: </span>
              {result.explanation}
            </p>
          )}
        </div>
      )}
      {footer}
    </div>
  );
}

function formatSeconds(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Pins locale + timeZone explicitly -- this is a client component, so it's
 * server-rendered for the initial paint and then hydrated. `toLocaleString()`
 * with no arguments falls back to the runtime's default locale/timezone,
 * which differs between the Node server and the browser and throws a
 * hydration mismatch (React error #418). Pinning both makes server and
 * client compute the identical string.
 */
function formatAttemptDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

/**
 * Mounted with `key={question.id}` by the parent so a fresh instance (and
 * fresh countdown) is created per question rather than reset via an effect
 * watching the question index -- the idiomatic React fix for "reset local
 * state when an identity changes" (see https://react.dev/learn/preserving-and-resetting-state).
 * `onExpire` is wrapped in useEffectEvent so the interval effect can call the
 * latest `goToNext`/`answers` closure from the parent without needing to
 * restart the interval every time the parent re-renders (e.g. on each answer
 * selection).
 */
function QuestionTimer({ totalSeconds, onExpire }: { totalSeconds: number; onExpire: () => void }) {
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const notifyExpire = useEffectEvent(onExpire);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (timeLeft === 0) {
      notifyExpire();
    }
  }, [timeLeft]);

  const urgent = timeLeft <= 10;
  return (
    <span
      role="timer"
      aria-label={`Time left on this question: ${formatSeconds(timeLeft)}`}
      className={`flex shrink-0 items-center gap-2 rounded-[10px] border px-3 py-1.5 text-[15px] font-bold tabular-nums ${
        urgent ? "border-danger/50 bg-danger/10 text-danger" : "border-border bg-surface text-foreground"
      }`}
    >
      <ClockIcon className={`h-4 w-4 ${urgent ? "" : "text-accent"}`} />
      {formatSeconds(timeLeft)}
      <span className="hidden text-xs font-normal text-muted sm:inline">per question</span>
    </span>
  );
}

function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border border-border bg-background p-3 text-center">
      <div className="text-lg font-bold text-foreground">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}

export function QuizPlayer({
  quiz,
  initialAttempts = [],
  estimatedSeconds = null,
  onSubmit,
  onCheck,
}: {
  quiz: QuizPublic;
  initialAttempts?: QuizAttempt[];
  /** The quiz's estimated duration from the curriculum, if set (shown in "About this quiz"). */
  estimatedSeconds?: number | null;
  onSubmit: (answers: QuizSubmitAnswer[], isPractice: boolean) => Promise<QuizSubmitResult>;
  onCheck: (questionId: string, answer: AnswerValue) => Promise<QuizQuestionResult>;
}) {
  const questions = [...quiz.questions].sort((a, b) => a.order - b.order);

  const [stage, setStage] = useState<Stage>("start");
  const [mode, setMode] = useState<QuizMode>("exam");
  const [revealInstantly, setRevealInstantly] = useState(true);
  const [attempts, setAttempts] = useState<QuizAttempt[]>(initialAttempts);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [checkResults, setCheckResults] = useState<Record<string, QuizQuestionResult>>({});
  const [checking, setChecking] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const router = useRouter();

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const currentChecked = currentQuestion ? checkResults[currentQuestion.id] : undefined;

  async function handleFinish(finalAnswers: Record<string, AnswerValue>) {
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload: QuizSubmitAnswer[] = questions.map((q) => ({
        question_id: q.id,
        answer: finalAnswers[q.id] ?? null,
      }));
      const res = await onSubmit(payload, mode === "practice");
      setResult(res);
      setStage("result");
      // A real pass counts toward course progress (P10-25): refresh the sidebar tick and progress bar.
      if (res.passed && mode !== "practice") router.refresh();
      setAttempts((prev) => [
        {
          id: `local-${Date.now()}`,
          is_practice: mode === "practice",
          score: res.score,
          total: res.total,
          passed: res.passed,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    } finally {
      setSubmitting(false);
    }
  }

  function goToNext(finalAnswers: Record<string, AnswerValue>) {
    if (isLastQuestion) {
      void handleFinish(finalAnswers);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }

  function handleStart(chosenMode: QuizMode) {
    setMode(chosenMode);
    setAnswers({});
    setCheckResults({});
    setCurrentIndex(0);
    setResult(null);
    setStage("playing");
  }

  function handleAnswerChange(value: AnswerValue) {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }));
  }

  function handleClearAnswer() {
    if (!currentQuestion) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  }

  async function handleCheckAnswer() {
    if (!currentQuestion) return;
    const value = answers[currentQuestion.id];
    if (value === undefined) return;
    setChecking(true);
    try {
      const res = await onCheck(currentQuestion.id, value);
      setCheckResults((prev) => ({ ...prev, [currentQuestion.id]: res }));
    } finally {
      setChecking(false);
    }
  }

  const resultsByQuestion = new Map(result?.results.map((r) => [r.question_id, r]) ?? []);
  const percent = result ? Math.round((result.score / Math.max(result.total, 1)) * 100) : 0;
  const officialAttempts = attempts.filter((a) => !a.is_practice).length;

  // --- Side column: question navigator, quiz facts, attempts -------------

  const navigator =
    stage === "playing" ? (
      <section className="flex flex-col gap-3 rounded-[14px] border border-border bg-surface p-[18px]">
        <h2 className="text-[15px] font-bold text-foreground">Questions</h2>
        {/* Status only while playing: questions are timed one at a time, so
            they're answered in order rather than jumped between. */}
        <ol className="grid grid-cols-5 gap-2">
          {questions.map((q, i) => {
            const isCurrent = i === currentIndex;
            const answered = answers[q.id] !== undefined;
            const done = i < currentIndex;
            return (
              <li
                key={q.id}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex h-10 items-center justify-center rounded-lg text-[13px] font-semibold ${
                  isCurrent
                    ? "border-2 border-accent text-accent"
                    : answered
                      ? "bg-accent text-accent-foreground"
                      : done
                        ? "border border-dashed border-border text-muted"
                        : "border border-border bg-background text-foreground/80"
                }`}
              >
                <span className="sr-only">Question </span>
                {i + 1}
                <span className="sr-only">
                  {isCurrent ? ", current" : answered ? ", answered" : done ? ", skipped" : ", not reached"}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted" aria-hidden="true">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-accent" />
            Answered
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border-2 border-accent" />
            Current
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-muted" />
            Skipped
          </span>
        </div>
      </section>
    ) : stage === "result" && result ? (
      <section className="flex flex-col gap-3 rounded-[14px] border border-border bg-surface p-[18px]">
        <h2 className="text-[15px] font-bold text-foreground">Review questions</h2>
        <ol className="grid grid-cols-5 gap-2">
          {questions.map((q, i) => {
            const r = resultsByQuestion.get(q.id);
            return (
              <li key={q.id}>
                <a
                  href={`#quiz-review-${i + 1}`}
                  aria-label={`Question ${i + 1}, ${r?.correct ? "correct" : "incorrect"}`}
                  className={`flex h-10 items-center justify-center rounded-lg text-[13px] font-semibold ${focusRing} ${
                    r?.correct ? "bg-success text-success-foreground" : "bg-danger text-danger-foreground"
                  }`}
                >
                  {i + 1}
                </a>
              </li>
            );
          })}
        </ol>
      </section>
    ) : null;

  const aside = (
    <div className="flex flex-col gap-4">
      {navigator}
      <section className="flex flex-col gap-2.5 rounded-[14px] border border-border bg-surface p-[18px] text-sm">
        <h2 className="text-[15px] font-bold text-foreground">About this quiz</h2>
        <dl className="flex flex-col gap-2.5">
          <div className="flex justify-between gap-2">
            <dt className="text-muted">To pass</dt>
            <dd className="font-semibold text-foreground">
              {Math.round(quiz.pass_threshold * 100)}% ({Math.ceil(quiz.pass_threshold * questions.length)} of{" "}
              {questions.length})
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Per question</dt>
            <dd className="font-semibold text-foreground">{quiz.time_limit_seconds} seconds</dd>
          </div>
          {estimatedSeconds ? (
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Estimated time</dt>
              <dd className="font-semibold text-foreground">{formatDuration(estimatedSeconds)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-2">
            <dt className="text-muted">Graded attempts</dt>
            <dd className="font-semibold text-foreground">{officialAttempts}</dd>
          </div>
        </dl>
      </section>
      {attempts.length > 0 && (
        <section className="flex flex-col gap-2 rounded-[14px] border border-border bg-surface p-[18px]">
          <h2 className="text-[15px] font-bold text-foreground">Your attempts</h2>
          <ul className="flex flex-col divide-y divide-border">
            {attempts.map((attempt) => {
              const attemptPercent = Math.round((attempt.score / Math.max(attempt.total, 1)) * 100);
              return (
                <li key={attempt.id} className="flex flex-col gap-1 py-2 text-sm first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-foreground">
                      {attempt.score} / {attempt.total} ({attemptPercent}%)
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        attempt.passed ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
                      }`}
                    >
                      {attempt.passed ? "Passed" : "Failed"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted">
                    <span>{formatAttemptDate(attempt.created_at)}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-medium ${
                        attempt.is_practice ? "bg-background text-muted" : "bg-accent/10 text-accent"
                      }`}
                    >
                      {attempt.is_practice ? "Practice" : "Exam"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );

  // --- Main column --------------------------------------------------------

  let main: React.ReactNode = null;

  if (stage === "start") {
    main = (
      <div className="flex flex-col gap-[18px] rounded-[14px] border border-border bg-surface p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile value={String(questions.length)} label="Questions" />
          <StatTile value={`${quiz.time_limit_seconds}s`} label="Per question" />
          <StatTile value={`${quiz.points_per_question} pt`} label="Per question" />
          <StatTile value={`${Math.round(quiz.pass_threshold * 100)}%`} label="To pass" />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => handleStart("exam")}
            className={`${btn} flex-1 bg-accent text-accent-foreground hover:bg-accent-hover`}
          >
            Start Quiz
          </button>
          <button
            type="button"
            onClick={() => handleStart("practice")}
            className={`${btn} flex-1 border border-border text-foreground hover:bg-background`}
          >
            Start Practice Mode
          </button>
        </div>
        <p className="text-xs text-muted">
          Practice mode lets you reveal the correct answer and explanation after each question. It doesn&apos;t
          count toward your official pass/fail record.
        </p>
      </div>
    );
  } else if (stage === "playing" && currentQuestion) {
    const hasAnswer = answers[currentQuestion.id] !== undefined;
    const showCheckButton = mode === "practice" && revealInstantly && !currentChecked;

    const actions = (
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          {hasAnswer && !currentChecked && (
            <button
              type="button"
              onClick={handleClearAnswer}
              className={`${btn} border border-border text-foreground hover:bg-background`}
            >
              Clear answer
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {showCheckButton ? (
            <button
              type="button"
              disabled={!hasAnswer || checking}
              onClick={handleCheckAnswer}
              className={`${btn} border border-border text-foreground hover:bg-background`}
            >
              {checking ? "Checking..." : "Check answer"}
            </button>
          ) : null}
          <button
            type="button"
            disabled={submitting}
            onClick={() => goToNext(answers)}
            className={`${btn} bg-accent text-accent-foreground hover:bg-accent-hover`}
          >
            {submitting ? "Submitting..." : isLastQuestion ? "Finish quiz" : "Next question →"}
          </button>
        </div>
      </div>
    );

    main = (
      <div className="flex flex-col gap-[18px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[13px] text-muted">
            Question {currentIndex + 1} of {questions.length}
            {mode === "practice" && " · Practice"}
          </span>
          <div
            className="h-1.5 min-w-24 flex-1 overflow-hidden rounded-full bg-border"
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuemin={1}
            aria-valuemax={questions.length}
            aria-valuenow={currentIndex + 1}
          >
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>
          <QuestionTimer
            key={currentQuestion.id}
            totalSeconds={quiz.time_limit_seconds}
            onExpire={() => goToNext(answers)}
          />
        </div>

        {mode === "practice" && (
          <button
            type="button"
            onClick={() => setRevealInstantly((v) => !v)}
            aria-pressed={revealInstantly}
            className={`flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-surface ${focusRing}`}
          >
            {revealInstantly ? <EyeIcon className="h-3.5 w-3.5" /> : <EyeOffIcon className="h-3.5 w-3.5" />}
            Show answer &amp; explanation instantly: {revealInstantly ? "On" : "Off"}
          </button>
        )}

        <QuestionCard
          question={currentQuestion}
          index={currentIndex}
          value={answers[currentQuestion.id]}
          onChange={handleAnswerChange}
          result={currentChecked}
          disabled={!!currentChecked}
          announce
          footer={actions}
        />
      </div>
    );
  } else if (stage === "result" && result) {
    main = (
      <div className="flex flex-col gap-4">
        <div
          role="status"
          className={`flex flex-col gap-3 rounded-[14px] border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
            result.passed ? "border-success/50 bg-success/10" : "border-danger/50 bg-danger/10"
          }`}
        >
          <div className="flex items-center gap-3">
            <TrophyIcon className={`h-8 w-8 shrink-0 ${result.passed ? "text-success" : "text-danger"}`} />
            <div>
              <p className="text-lg font-bold text-foreground">
                Score: {result.score} / {result.total} ({percent}%)
              </p>
              <p className={`text-sm font-medium ${result.passed ? "text-success" : "text-danger"}`}>
                {result.passed
                  ? "Passed"
                  : `Not passed -- ${Math.round(result.pass_threshold * 100)}% needed to pass`}
                {mode === "practice" && " (practice attempt -- not recorded as official)"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStage("start")}
            className={`${btn} border border-border bg-surface text-foreground hover:bg-background`}
          >
            Retake quiz
          </button>
        </div>

        {mode !== "practice" && result.passed && (
          <p className="text-sm text-muted">This quiz now counts toward your course progress.</p>
        )}

        {(result.certificates_issued ?? []).length + (result.milestones_awarded ?? []).length > 0 && (
          <div role="status" className="flex flex-col gap-2 rounded-[14px] border border-accent/30 bg-accent/5 p-3 text-sm">
            {(result.certificates_issued ?? []).map((certificate) => (
              <div key={certificate.id} className="flex items-center gap-2">
                <TrophyIcon className="h-5 w-5 shrink-0 text-accent" />
                <span>
                  Congratulations! You earned a certificate for <span className="font-semibold">{certificate.title}</span>.
                </span>
              </div>
            ))}
            {(result.milestones_awarded ?? []).map((milestone) => (
              <div key={milestone.id} className="flex items-center gap-2">
                <TrophyIcon className="h-5 w-5 shrink-0 text-accent" />
                <span>
                  Milestone unlocked: <span className="font-semibold">{milestone.title}</span> (+{milestone.points} points)
                </span>
              </div>
            ))}
            {(result.certificates_issued ?? []).length > 0 && (
              <Link href="/student/certificates" className="w-fit text-accent underline hover:text-accent-hover">
                View my certificates
              </Link>
            )}
          </div>
        )}

        {result.achievements_awarded.length > 0 && (
          <div className="flex flex-col gap-2 rounded-[14px] border border-accent/30 bg-accent/5 p-3 text-sm">
            {result.achievements_awarded.map((achievement) => (
              <div key={achievement.id} className="flex items-center gap-2">
                <TrophyIcon className="h-5 w-5 shrink-0 text-accent" />
                <span>
                  Achievement unlocked: <span className="font-semibold">{achievement.title}</span> (+
                  {achievement.points} points)
                </span>
              </div>
            ))}
            <Link href="/student/achievements" className="w-fit text-accent underline hover:text-accent-hover">
              View my achievements
            </Link>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-foreground">Review</h2>
          {questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              anchorId={`quiz-review-${index + 1}`}
              question={question}
              index={index}
              value={answers[question.id]}
              onChange={() => {}}
              result={resultsByQuestion.get(question.id)}
              disabled
            />
          ))}
        </div>
      </div>
    );
  }

  if (main === null) return null;

  // Question beside its navigator/facts when the content area is wide
  // enough (container query), stacked below that.
  return (
    <div className="@container [overflow-wrap:anywhere]">
      <div className="grid grid-cols-1 items-start gap-6 @4xl:grid-cols-[minmax(0,860px)_minmax(300px,360px)] @4xl:justify-between">
        <div className="min-w-0">{main}</div>
        <aside aria-label="Quiz details" className="min-w-0 @4xl:sticky @4xl:top-20">
          {aside}
        </aside>
      </div>
    </div>
  );
}
