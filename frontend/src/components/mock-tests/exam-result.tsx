import Link from "next/link";

import { miniMarkdown } from "@/lib/mini-markdown";
import type { MockAttempt } from "@/lib/mock-tests";
import { StartExamButton } from "@/components/mock-tests/start-exam-button";

const LETTERS = "ABCDEFGHIJ";

function duration(fromIso: string, toIso: string) {
  const mins = Math.max(1, Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60000));
  return mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`;
}

/** The scored attempt: headline result, per-domain breakdown, then every
 * question with the learner's answer, the correct one and why. `upsell` is
 * the Premium prompt the page passes for learners without Premium, shown
 * right after the score. */
export function ExamResult({
  attempt,
  filter,
  upsell,
}: {
  attempt: MockAttempt;
  filter: "all" | "wrong";
  upsell?: React.ReactNode;
}) {
  const results = attempt.results ?? [];
  const shown = filter === "wrong" ? results.filter((r) => !r.is_correct) : results;
  const wrongCount = results.filter((r) => !r.is_correct).length;
  const passed = !!attempt.passed;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/mock-tests/${attempt.certification_slug}`} className="text-sm text-muted hover:text-foreground">
          ← {attempt.exam_code} mock tests
        </Link>
        <StartExamButton examId={attempt.exam_id} resumeAttemptId={null} retake />
      </div>

      <section
        className={`flex flex-col gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center sm:justify-between ${
          passed ? "border-emerald-500/40 bg-emerald-500/10" : "border-red-500/40 bg-red-500/10"
        }`}
      >
        <div>
          <p className="text-sm font-semibold text-muted">{attempt.exam_title}</p>
          <h1 className={`text-3xl font-bold ${passed ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
            {passed ? "Pass" : "Not yet"} · {attempt.percent}%
          </h1>
          <p className="mt-1 text-sm text-foreground">
            {attempt.score} of {attempt.total} correct · pass mark {attempt.pass_percent}% · finished in{" "}
            {duration(attempt.started_at, attempt.submitted_at ?? attempt.deadline_at)}
          </p>
        </div>
        <div className="rounded-xl bg-surface px-5 py-3 text-center">
          <p className="text-3xl font-bold tabular-nums text-foreground">{attempt.scaled_score}</p>
          <p className="text-xs text-muted">Scaled score (est.) · pass 720</p>
        </div>
      </section>

      {upsell}

      {attempt.domain_results && attempt.domain_results.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-foreground">Results by domain</h2>
          <ul className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
            {attempt.domain_results.map((d) => {
              const pct = d.total ? Math.round((100 * d.correct) / d.total) : 0;
              const ok = pct >= attempt.pass_percent;
              return (
                <li key={d.domain} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-foreground">{d.domain}</span>
                    <span className="shrink-0 tabular-nums text-muted">
                      {d.correct}/{d.total} · <span className={ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600"}>{pct}%</span>
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-background">
                    <div className={`h-full rounded-full ${ok ? "bg-emerald-500" : "bg-red-500"}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted">Domains under {attempt.pass_percent}% are the ones to study next.</p>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-foreground">Answers and explanations</h2>
          <div className="flex gap-1 rounded-lg border border-border p-1 text-sm">
            <Link
              href="?show=all"
              scroll={false}
              className={`rounded-md px-3 py-1 ${filter === "all" ? "bg-accent text-accent-foreground" : "text-muted"}`}
            >
              All ({results.length})
            </Link>
            <Link
              href="?show=wrong"
              scroll={false}
              className={`rounded-md px-3 py-1 ${filter === "wrong" ? "bg-accent text-accent-foreground" : "text-muted"}`}
            >
              Incorrect ({wrongCount})
            </Link>
          </div>
        </div>

        <ol className="flex flex-col gap-4">
          {shown.map((r) => {
            const number = results.indexOf(r) + 1;
            return (
              <li key={r.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-muted">Question {number}</span>
                  {r.domain && <span className="rounded-full bg-background px-2 py-0.5 text-muted">{r.domain}</span>}
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 font-semibold ${
                      r.is_correct
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : r.selected.length === 0
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-red-500/15 text-red-700 dark:text-red-400"
                    }`}
                  >
                    {r.is_correct ? "Correct" : r.selected.length === 0 ? "Not answered" : "Incorrect"}
                  </span>
                </div>
                <div
                  className="prose prose-sm max-w-none dark:prose-invert prose-code:before:content-none prose-code:after:content-none"
                  dangerouslySetInnerHTML={{ __html: miniMarkdown(r.prompt) }}
                />
                <ul className="flex flex-col gap-1.5">
                  {r.options.map((option, i) => {
                    const isCorrect = r.correct.includes(i);
                    const picked = r.selected.includes(i);
                    return (
                      <li
                        key={i}
                        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
                          isCorrect
                            ? "border-emerald-500/50 bg-emerald-500/10"
                            : picked
                              ? "border-red-500/50 bg-red-500/10"
                              : "border-border"
                        }`}
                      >
                        <span className="font-semibold text-muted">{LETTERS[i]}.</span>
                        <span
                          className="min-w-0 flex-1 [&_p]:m-0"
                          dangerouslySetInnerHTML={{ __html: miniMarkdown(option) }}
                        />
                        {isCorrect && <span className="shrink-0 text-xs font-semibold text-emerald-700 dark:text-emerald-400">Correct</span>}
                        {picked && !isCorrect && <span className="shrink-0 text-xs font-semibold text-red-700 dark:text-red-400">Your answer</span>}
                        {picked && isCorrect && <span className="sr-only">(your answer)</span>}
                      </li>
                    );
                  })}
                </ul>
                {r.explanation && (
                  <div className="rounded-xl bg-background p-4">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Explanation</p>
                    <div
                      className="prose prose-sm max-w-none dark:prose-invert prose-code:before:content-none prose-code:after:content-none"
                      dangerouslySetInnerHTML={{ __html: miniMarkdown(r.explanation) }}
                    />
                  </div>
                )}
                {r.references.length > 0 && (
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {r.references.map((ref) => (
                      <li key={ref.url}>
                        <a href={ref.url} target="_blank" rel="noopener noreferrer" className="text-accent underline hover:text-accent-hover">
                          {ref.title} ↗
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
        {shown.length === 0 && <p className="text-sm text-muted">No incorrect answers. Great work!</p>}
      </section>
    </main>
  );
}
