import { miniMarkdown } from "@/lib/mini-markdown";
import type { MockSampleQuestion } from "@/lib/mock-tests";

const LETTERS = "ABCDEFGHIJ";
const PROSE =
  "prose prose-sm max-w-none dark:prose-invert prose-code:before:content-none prose-code:after:content-none prose-pre:overflow-x-auto";

/** A public sample question: the question and options, with the answer and
 * explanation behind "Show answer" (in the page HTML, so search engines and
 * screen readers get all of it). */
export function SampleQuestion({
  q,
  number,
  label = "Sample question",
  showDomain = true,
}: {
  q: MockSampleQuestion;
  number: number;
  label?: string;
  showDomain?: boolean;
}) {
  const answer = q.correct.map((i) => LETTERS[i]).join(" and ");
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-muted">
          {label} {number}
        </span>
        {showDomain && q.domain && <span className="rounded-full bg-background px-2 py-0.5 text-muted">{q.domain}</span>}
        {q.type === "multiple" && (
          <span className="rounded-full bg-accent/15 px-2 py-0.5 font-semibold text-accent">Choose {q.choose}</span>
        )}
      </div>
      <div className={PROSE} dangerouslySetInnerHTML={{ __html: miniMarkdown(q.prompt) }} />
      <ol className="flex flex-col gap-1.5">
        {q.options.map((option, i) => (
          <li key={i} className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-sm">
            <span className="font-semibold text-muted">{LETTERS[i]}.</span>
            <span className="min-w-0 flex-1 break-words [&_p]:m-0" dangerouslySetInnerHTML={{ __html: miniMarkdown(option) }} />
          </li>
        ))}
      </ol>
      <details className="group rounded-xl bg-background">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-semibold text-accent [&::-webkit-details-marker]:hidden">
          <span>Show answer and explanation</span>
          <span aria-hidden className="transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="flex flex-col gap-2 px-4 pb-4">
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Answer: {answer}</p>
          {q.explanation && <div className={PROSE} dangerouslySetInnerHTML={{ __html: miniMarkdown(q.explanation) }} />}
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
        </div>
      </details>
    </article>
  );
}
