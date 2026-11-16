"use client";

import { useEffect, useEffectEvent, useState } from "react";
import Link from "next/link";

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
import { CheckCircleIcon, ClockIcon, EyeIcon, EyeOffIcon, TrophyIcon, XCircleIcon } from "@/components/ui/icons";

type AnswerValue = number | boolean | Record<string, string>;
type QuizMode = "exam" | "practice";
type Stage = "start" | "playing" | "result";

function QuestionCard({
  question,
  index,
  value,
  onChange,
  result,
  disabled,
}: {
  question: QuizQuestionPublic;
  index: number;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
  result?: QuizQuestionResult;
  disabled: boolean;
}) {
  const cardBorder = result ? (result.correct ? "border-emerald-500/50" : "border-red-500/50") : "border-border";

  return (
    <div className={`flex flex-col gap-3 rounded-xl border ${cardBorder} bg-surface p-4 shadow-sm`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-foreground">
          {index + 1}. {question.prompt}
        </p>
        {result && (
          <span className="shrink-0">
            {result.correct ? (
              <CheckCircleIcon className="h-5 w-5 text-emerald-500" />
            ) : (
              <XCircleIcon className="h-5 w-5 text-red-500" />
            )}
          </span>
        )}
      </div>

      {(question.type === "MCQ" || question.type === "FILL_BLANK") && (
        <div className="flex flex-col gap-2">
          {(question.data as McqData).options.map((option, i) => {
            const selected = value === i;
            const isCorrectAnswer = result && result.correct_answer === i;
            return (
              <button
                key={i}
                type="button"
                disabled={disabled}
                onClick={() => onChange(i)}
                className={`cursor-pointer rounded-md border px-3 py-2 text-left text-sm transition-colors disabled:cursor-default ${
                  result
                    ? isCorrectAnswer
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : selected
                        ? "border-red-500 bg-red-500/10 text-red-700 dark:text-red-400"
                        : "border-border"
                    : selected
                      ? "border-accent bg-accent/10"
                      : "border-border hover:bg-background"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      )}

      {question.type === "TRUE_FALSE" && (
        <div className="flex gap-2">
          {[true, false].map((bool) => {
            const selected = value === bool;
            const isCorrectAnswer = result && result.correct_answer === bool;
            return (
              <button
                key={String(bool)}
                type="button"
                disabled={disabled}
                onClick={() => onChange(bool)}
                className={`flex-1 cursor-pointer rounded-md border px-3 py-2 text-sm transition-colors disabled:cursor-default ${
                  result
                    ? isCorrectAnswer
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : selected
                        ? "border-red-500 bg-red-500/10 text-red-700 dark:text-red-400"
                        : "border-border"
                    : selected
                      ? "border-accent bg-accent/10"
                      : "border-border hover:bg-background"
                }`}
              >
                {bool ? "True" : "False"}
              </button>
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
              <div key={left} className="flex items-center gap-2 text-sm">
                <span className="w-1/3 shrink-0 truncate font-medium text-foreground">{left}</span>
                <span className="text-muted">&rarr;</span>
                <select
                  disabled={disabled}
                  value={current}
                  onChange={(e) => onChange({ ...(value as Record<string, string>), [left]: e.target.value })}
                  className={`flex-1 rounded-md border bg-surface px-2 py-1.5 text-sm ${
                    result ? (isRowCorrect ? "border-emerald-500" : "border-red-500") : "border-border"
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
                  <span className="shrink-0 text-xs text-emerald-600 dark:text-emerald-400">{correctMap[left]}</span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {result?.explanation && (
        <p className="rounded-md bg-background px-3 py-2 text-xs text-muted">
          <span className="font-medium text-foreground">Explanation: </span>
          {result.explanation}
        </p>
      )}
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
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold ${
        urgent
          ? "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400"
          : "border-border bg-background text-foreground"
      }`}
    >
      <ClockIcon className="h-4 w-4" />
      {formatSeconds(timeLeft)}
    </span>
  );
}

export function QuizPlayer({
  quiz,
  initialAttempts = [],
  onSubmit,
  onCheck,
}: {
  quiz: QuizPublic;
  initialAttempts?: QuizAttempt[];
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

  if (stage === "start") {
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-background p-3 text-center">
            <div className="text-lg font-bold text-foreground">{questions.length}</div>
            <div className="text-xs text-muted">Questions</div>
          </div>
          <div className="rounded-lg border border-border bg-background p-3 text-center">
            <div className="text-lg font-bold text-foreground">{quiz.time_limit_seconds}s</div>
            <div className="text-xs text-muted">Per question</div>
          </div>
          <div className="rounded-lg border border-border bg-background p-3 text-center">
            <div className="text-lg font-bold text-foreground">{quiz.points_per_question} pt</div>
            <div className="text-xs text-muted">Per question</div>
          </div>
          <div className="rounded-lg border border-border bg-background p-3 text-center">
            <div className="text-lg font-bold text-foreground">{Math.round(quiz.pass_threshold * 100)}%</div>
            <div className="text-xs text-muted">To pass</div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => handleStart("exam")}
            className="flex-1 cursor-pointer rounded-md bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            Start Quiz
          </button>
          <button
            type="button"
            onClick={() => handleStart("practice")}
            className="flex-1 cursor-pointer rounded-md border border-border px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface"
          >
            Start Practice Mode
          </button>
        </div>
        <p className="text-xs text-muted">
          Practice mode lets you reveal the correct answer and explanation after each question. It doesn&apos;t
          count toward your official pass/fail record.
        </p>

        {attempts.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">Your attempts</h3>
            <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
              {attempts.map((attempt) => {
                const attemptPercent = Math.round((attempt.score / Math.max(attempt.total, 1)) * 100);
                return (
                  <li
                    key={attempt.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          attempt.is_practice ? "bg-background text-muted" : "bg-accent/10 text-accent"
                        }`}
                      >
                        {attempt.is_practice ? "Practice" : "Exam"}
                      </span>
                      <span className="text-foreground">
                        {attempt.score} / {attempt.total} ({attemptPercent}%)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          attempt.passed
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-red-500/10 text-red-600 dark:text-red-400"
                        }`}
                      >
                        {attempt.passed ? "Passed" : "Failed"}
                      </span>
                      <span className="shrink-0 text-xs text-muted">{formatAttemptDate(attempt.created_at)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  }

  if (stage === "playing" && currentQuestion) {
    const hasAnswer = answers[currentQuestion.id] !== undefined;
    const showCheckButton = mode === "practice" && revealInstantly && !currentChecked;

    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-1 flex-col gap-1">
            <span className="text-xs font-medium text-muted">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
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
            className="flex w-fit cursor-pointer items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-surface"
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
        />

        <div className="flex items-center justify-end gap-2">
          {showCheckButton ? (
            <button
              type="button"
              disabled={!hasAnswer || checking}
              onClick={handleCheckAnswer}
              className="cursor-pointer rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checking ? "Checking..." : "Check answer"}
            </button>
          ) : null}
          <button
            type="button"
            disabled={submitting}
            onClick={() => goToNext(answers)}
            className="cursor-pointer rounded-md bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Submitting..." : isLastQuestion ? "Finish quiz" : "Next question"}
          </button>
        </div>
      </div>
    );
  }

  if (stage === "result" && result) {
    return (
      <div className="flex flex-col gap-4">
        <div
          className={`flex flex-col gap-2 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            result.passed ? "border-emerald-500/50 bg-emerald-500/10" : "border-red-500/50 bg-red-500/10"
          }`}
        >
          <div className="flex items-center gap-3">
            <TrophyIcon className={`h-8 w-8 ${result.passed ? "text-emerald-500" : "text-red-500"}`} />
            <div>
              <p className="text-lg font-bold text-foreground">
                Score: {result.score} / {result.total} ({percent}%)
              </p>
              <p className={`text-sm font-medium ${result.passed ? "text-emerald-600" : "text-red-600"}`}>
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
            className="shrink-0 cursor-pointer rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-background"
          >
            Retake quiz
          </button>
        </div>

        {result.achievements_awarded.length > 0 && (
          <div className="flex flex-col gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 text-sm">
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
          <h3 className="text-sm font-semibold text-foreground">Review</h3>
          {questions.map((question, index) => (
            <QuestionCard
              key={question.id}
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

  return null;
}
