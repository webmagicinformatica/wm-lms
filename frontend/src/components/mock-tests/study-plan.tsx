import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import type { MockStudyPlan } from "@/lib/mock-tests";
import { StartExamButton } from "@/components/mock-tests/start-exam-button";
import { BookOpenIcon, LockIcon, SparkleIcon } from "@/components/ui/icons";

function Heading() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="text-lg font-bold text-foreground">Your study plan</h2>
      <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
        <SparkleIcon className="h-3 w-3" /> Premium
      </span>
    </div>
  );
}

/** After every full exam (Premium): weakest domains first, each with the
 * lessons that teach it, then the next exam to take. Streams in after the
 * score (the first plan for a pack may wait for the AI lesson match). */
export async function StudyPlanSection({ attemptId }: { attemptId: string }) {
  const plan = await apiFetch<MockStudyPlan>(`/api/mock-attempts/${attemptId}/study-plan`).catch(() => null);
  if (!plan || plan.domains.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <Heading />
      <ol className="flex flex-col gap-3">
        {plan.domains.map((d, i) => {
          const ok = d.percent >= plan.pass_percent;
          return (
            <li key={d.domain} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    ok ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-red-500/15 text-red-700 dark:text-red-400"
                  }`}
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground">{d.domain}</p>
                  <p className="text-xs text-muted">
                    You scored <span className={ok ? "font-semibold text-emerald-700 dark:text-emerald-400" : "font-semibold text-red-700 dark:text-red-400"}>{d.percent}%</span>{" "}
                    ({d.correct}/{d.total}){d.weight ? ` · ${d.weight}% of the exam` : ""}
                    {ok ? " · keep it fresh" : i === 0 ? " · start here" : ""}
                  </p>
                </div>
              </div>
              {d.lessons.length > 0 ? (
                <ul className="flex flex-col gap-1.5 sm:pl-11">
                  {d.lessons.map((l) => (
                    <li key={l.lesson_id}>
                      <Link
                        href={`/courses/${l.course_slug}/lessons/${l.lesson_id}`}
                        className="flex min-w-0 items-start gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm hover:border-accent/60"
                      >
                        <BookOpenIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        <span className="min-w-0">
                          <span className="block font-medium text-foreground">{l.lesson_title}</span>
                          <span className="block text-xs text-muted">{l.course_title}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted sm:pl-11">
                  Re-read the explanations for this domain below; we&apos;ll link lessons here as our courses cover it.
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {plan.next_exam && (
        <div className="flex flex-col gap-3 rounded-2xl border border-accent/40 bg-accent/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">Next exam to take</p>
            <p className="font-semibold text-foreground">{plan.next_exam.title}</p>
            <p className="text-sm text-muted">{plan.next_exam.reason}. Study the top domain first, then take it.</p>
          </div>
          <StartExamButton examId={plan.next_exam.id} resumeAttemptId={plan.next_exam.in_progress_attempt_id} retake={false} />
        </div>
      )}
    </section>
  );
}

export function StudyPlanSkeleton() {
  return (
    <section className="flex flex-col gap-3" aria-busy="true">
      <Heading />
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
        <p className="text-sm text-muted">Building your study plan from your weakest domains…</p>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-10 animate-pulse rounded-lg bg-background" />
        ))}
      </div>
    </section>
  );
}

/** What a learner without Premium sees in place of the plan (no data, no
 * AI call). The page's one upgrade prompt carries the link. */
export function StudyPlanLocked({ weakest }: { weakest: string | null }) {
  return (
    <section className="flex flex-col gap-3">
      <Heading />
      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5">
        <div aria-hidden className="flex select-none flex-col gap-2 opacity-60 blur-[3px]">
          {[weakest ?? "Your weakest domain", "Next domain to study", "Then this one"].map((t, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg bg-background px-3 py-2.5 text-sm">
              <span className="h-6 w-6 shrink-0 rounded-full bg-red-500/20" />
              <span className="font-medium text-foreground">{t}</span>
              <span className="ml-auto h-2 w-16 rounded-full bg-border" />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <p className="flex max-w-sm items-center gap-2 rounded-xl border border-border bg-surface/95 px-4 py-3 text-sm text-foreground shadow-sm">
            <LockIcon className="h-4 w-4 shrink-0 text-muted" />
            Premium members get a study plan after every exam: weakest domains first, with the lessons to fix them.
          </p>
        </div>
      </div>
    </section>
  );
}
