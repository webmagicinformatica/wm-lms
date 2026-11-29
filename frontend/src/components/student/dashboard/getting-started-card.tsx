import Link from "next/link";

import { dismissGettingStartedAction } from "@/app/student/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { ChevronRightIcon, CloseIcon, SparkleIcon } from "@/components/ui/icons";
import type { GettingStarted } from "@/lib/student-dashboard";

import { CARD, FOCUS, ICON_TILE, ProgressBar } from "./ui";

/** Premium members' first steps (backend GET /api/premium/getting-started):
 * computed from real data, gone once every step is done or the learner
 * dismisses it (saved on their account). */
export function GettingStartedCard({ data }: { data: GettingStarted }) {
  const done = data.steps.filter((s) => s.done).length;
  const total = data.steps.length;
  const next = data.steps.find((s) => !s.done);
  return (
    <section
      aria-labelledby="getting-started-heading"
      className={`${CARD} relative flex min-w-0 flex-col gap-4 overflow-hidden p-5 sm:p-6`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-20 h-64 w-64 rounded-full bg-accent/15 blur-3xl dark:bg-accent/10"
      />
      <div className="relative flex items-start gap-3">
        <span className={`${ICON_TILE} bg-accent/15 text-foreground`}>
          <SparkleIcon className="h-5 w-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">Premium Career</span>
          <h2 id="getting-started-heading" className="text-lg font-semibold tracking-tight text-foreground">
            Getting started
          </h2>
          <p className="text-sm text-muted">
            {done === 0
              ? "Five quick steps to get the most from your pass."
              : `${done} of ${total} done. ${next ? `Next: ${next.label.charAt(0).toLowerCase() + next.label.slice(1)}.` : ""}`}
          </p>
        </div>
        <form action={dismissGettingStartedAction} className="-mt-1 -mr-1 shrink-0">
          <SubmitButton
            ariaLabel="Hide the getting started checklist"
            pendingLabel="…"
            className={`flex h-11 w-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-background hover:text-foreground ${FOCUS}`}
          >
            <CloseIcon className="h-5 w-5" />
          </SubmitButton>
        </form>
      </div>

      <ProgressBar percent={total ? (done / total) * 100 : 0} label="Getting started progress" className="relative h-2" />

      <ol className="relative grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {data.steps.map((step, i) => (
          <li key={step.key} className="min-w-0">
            {step.done ? (
              <div className="flex h-full items-center gap-3 rounded-xl border border-border bg-background/60 p-3 lg:flex-col lg:items-start">
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-4 w-4">
                    <path d="m6 12.5 4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="min-w-0 text-sm font-medium text-muted line-through decoration-muted/50">
                  <span className="sr-only">Done: </span>
                  {step.label}
                </span>
              </div>
            ) : (
              <Link
                href={step.href}
                className={`group flex h-full items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-accent/70 lg:flex-col lg:items-start ${FOCUS}`}
              >
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-xs font-bold tabular-nums text-foreground"
                >
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold text-foreground">{step.label}</span>
                  <span className="text-xs text-muted">{step.hint}</span>
                </span>
                <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 lg:hidden" />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
