import { miniMarkdown, OPTION_HTML_CLASS } from "@/lib/mini-markdown";

const LETTERS = "ABCDEFGHIJ";

export type ReviewableQuestion = {
  id: string;
  domain: string | null;
  prompt: string;
  options: string[];
  correct: number[];
  /** Omit for a sample question (nobody answered it). */
  selected?: number[];
  is_correct?: boolean;
  explanation: string | null;
  references: { title: string; url: string }[];
};

const PROSE =
  "prose prose-sm max-w-none dark:prose-invert prose-code:before:content-none prose-code:after:content-none prose-pre:overflow-x-auto";

/** One question with the right answer marked, the learner's answer (when
 * there is one) and the explanation: the full-exam review, the readiness
 * check's reviewed questions and the public sample questions. `footer` is
 * extra content under the explanation (e.g. the AI tutor). */
export function QuestionReview({
  q,
  label,
  footer,
}: {
  q: ReviewableQuestion;
  label: string;
  footer?: React.ReactNode;
}) {
  const answered = q.selected !== undefined;
  const selected = q.selected ?? [];
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-muted">{label}</span>
        {q.domain && <span className="rounded-full bg-background px-2 py-0.5 text-muted">{q.domain}</span>}
        {answered && (
          <span
            className={`ml-auto rounded-full px-2 py-0.5 font-semibold ${
              q.is_correct
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                : selected.length === 0
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-red-500/15 text-red-700 dark:text-red-400"
            }`}
          >
            {q.is_correct ? "Correct" : selected.length === 0 ? "Not answered" : "Incorrect"}
          </span>
        )}
      </div>
      <div className={PROSE} dangerouslySetInnerHTML={{ __html: miniMarkdown(q.prompt) }} />
      <ul className="flex flex-col gap-1.5">
        {q.options.map((option, i) => {
          const isCorrect = q.correct.includes(i);
          const picked = selected.includes(i);
          return (
            <li
              key={i}
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
                isCorrect ? "border-emerald-500/50 bg-emerald-500/10" : picked ? "border-red-500/50 bg-red-500/10" : "border-border"
              }`}
            >
              <span className="font-semibold text-muted">{LETTERS[i]}.</span>
              <span className={OPTION_HTML_CLASS} dangerouslySetInnerHTML={{ __html: miniMarkdown(option) }} />
              {isCorrect && <span className="shrink-0 text-xs font-semibold text-emerald-700 dark:text-emerald-400">Correct</span>}
              {picked && !isCorrect && <span className="shrink-0 text-xs font-semibold text-red-700 dark:text-red-400">Your answer</span>}
              {picked && isCorrect && <span className="sr-only">(your answer)</span>}
            </li>
          );
        })}
      </ul>
      {q.explanation && (
        <div className="rounded-xl bg-background p-4">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Explanation</p>
          <div className={PROSE} dangerouslySetInnerHTML={{ __html: miniMarkdown(q.explanation) }} />
        </div>
      )}
      {q.references.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {q.references.map((ref) => (
            <li key={ref.url} className="min-w-0 break-words">
              <a href={ref.url} target="_blank" rel="noopener noreferrer" className="text-accent underline hover:text-accent-hover">
                {ref.title} ↗
              </a>
            </li>
          ))}
        </ul>
      )}
      {footer}
    </div>
  );
}

/** Per-domain score bars (full exam and readiness check). */
export function DomainBars({
  rows,
  passPercent,
}: {
  rows: { domain: string; correct: number; total: number }[];
  passPercent: number;
}) {
  return (
    <ul className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      {rows.map((d) => {
        const pct = d.total ? Math.round((100 * d.correct) / d.total) : 0;
        const ok = pct >= passPercent;
        return (
          <li key={d.domain} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 font-medium text-foreground">{d.domain}</span>
              <span className="shrink-0 tabular-nums text-muted">
                {d.correct}/{d.total} · <span className={ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>{pct}%</span>
              </span>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-background"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${d.domain}: ${pct}%`}
            >
              <div className={`h-full rounded-full ${ok ? "bg-emerald-500" : "bg-red-500"}`} style={{ width: `${Math.max(pct, 2)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
