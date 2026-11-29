"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { loadAssessmentAction, submitAssessmentAction } from "@/app/jobs/[slug]/readiness/actions";
import type { AssessmentQuestion, AssessmentResult } from "@/lib/career";
import { miniMarkdown } from "@/lib/mini-markdown";

const L = "ABCD";

/** The job's AI-generated skills test: start, answer, submit, see results. */
export function JobAssessment({ slug, count, lastPercent }: { slug: string; count: number; lastPercent: number | null }) {
  const router = useRouter();
  const [questions, setQuestions] = useState<AssessmentQuestion[] | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    const r = await loadAssessmentAction(slug);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setQuestions(r.data);
    setAnswers(r.data.map(() => null));
    setResult(null);
  }

  async function submit() {
    if (!questions) return;
    setBusy(true);
    const r = await submitAssessmentAction(slug, answers);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setResult(r.data);
    setQuestions(null);
    router.refresh();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-lg font-bold text-foreground">
          You scored {result.score}/{result.total} ({result.percent}%)
        </p>
        {result.weak_skills.length > 0 && (
          <p className="text-sm text-muted">Focus on: {result.weak_skills.join(", ")}</p>
        )}
        <ol className="flex flex-col gap-3">
          {result.results.map((q, i) => (
            <li key={i} className="flex flex-col gap-2 rounded-xl border border-border bg-background p-4 text-sm">
              <p className="font-medium text-foreground">
                {i + 1}. {q.prompt}{" "}
                <span className={q.is_correct ? "text-emerald-600 dark:text-emerald-400" : "text-red-600"}>
                  {q.is_correct ? "✓ Correct" : "✗ Incorrect"}
                </span>
              </p>
              <ul className="flex flex-col gap-1">
                {q.options.map((o, j) => (
                  <li
                    key={j}
                    className={`rounded-md px-2 py-1 ${j === q.correct ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : j === q.selected ? "bg-red-500/10 text-red-700 dark:text-red-400" : "text-muted"}`}
                  >
                    {L[j]}. {o}
                  </li>
                ))}
              </ul>
              {q.explanation && <p className="text-muted">{q.explanation}</p>}
            </li>
          ))}
        </ol>
        <button type="button" onClick={start} className="w-fit rounded-lg border border-border px-4 py-2 text-sm font-semibold">
          Retake
        </button>
      </div>
    );
  }

  if (!questions) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm text-muted">
          {count} questions built for this role from its required skills. Takes about {Math.max(5, count)} minutes.
          {lastPercent !== null && ` Your last score: ${lastPercent}%.`}
        </p>
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-70"
        >
          {busy ? "Loading…" : lastPercent !== null ? "Retake the assessment" : "Start the assessment"}
        </button>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  const answered = answers.filter((a) => a !== null).length;
  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {questions.map((q, i) => (
          <li key={i} className="flex flex-col gap-2">
            <div
              className="prose prose-sm max-w-none font-medium dark:prose-invert [&_p]:m-0"
              dangerouslySetInnerHTML={{ __html: miniMarkdown(`${i + 1}. ${q.prompt}`) }}
            />
            <fieldset className="flex flex-col gap-1.5">
              <legend className="sr-only">Question {i + 1}</legend>
              {q.options.map((o, j) => (
                <label
                  key={j}
                  className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm ${answers[i] === j ? "border-accent bg-accent/10" : "border-border bg-background"}`}
                >
                  <input
                    type="radio"
                    name={`q${i}`}
                    checked={answers[i] === j}
                    onChange={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="text-muted">{L[j]}.</strong> {o}
                  </span>
                </label>
              ))}
            </fieldset>
          </li>
        ))}
      </ol>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-70"
        >
          {busy ? "Scoring…" : "Submit answers"}
        </button>
        <span className="text-xs text-muted">
          {answered}/{questions.length} answered
        </span>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
