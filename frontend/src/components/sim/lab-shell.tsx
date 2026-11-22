"use client";

import Link from "next/link";
import { Fragment, useState } from "react";

import type { SimLabDef } from "@/lib/sim/types";

/** Renders `code` and **bold** spans and keeps line breaks. */
export function Rich({ text }: { text: string }) {
  return (
    <span className="whitespace-pre-line">
      {text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code
            key={i}
            className="rounded bg-background px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
          >
            {part.slice(1, -1)}
          </code>
        ) : part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="font-semibold text-foreground">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </span>
  );
}

export function storageKey(slug: string) {
  return `wm-sim-lab:${slug}`;
}

export function loadSaved(slug: string): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(slug)) ?? "[]");
    return Array.isArray(saved) ? saved.map(String) : [];
  } catch {
    return [];
  }
}

export function saveInputs(slug: string, inputs: string[]) {
  try {
    localStorage.setItem(storageKey(slug), JSON.stringify(inputs.slice(-200)));
  } catch {
    // Private mode etc.: progress just isn't kept.
  }
}

/**
 * The frame every practice lab shares: progress bar, the step list (the
 * current step expanded, with "Show me" + "Use it"), the "step done"
 * banner, the finish card, and the workspace (terminal, chat...) passed as
 * children.
 */
export function LabShell({
  lab,
  stepIndex,
  justPassed,
  onUseHint,
  onReset,
  courseHref,
  courseLabel,
  children,
}: {
  lab: SimLabDef;
  stepIndex: number;
  justPassed: string | null;
  onUseHint: (hint: string) => void;
  onReset: () => void;
  courseHref?: string;
  courseLabel?: string;
  children: React.ReactNode;
}) {
  const [hintFor, setHintFor] = useState<number | null>(null);
  const done = stepIndex >= lab.steps.length;
  const progress = Math.round(
    (Math.min(stepIndex, lab.steps.length) / lab.steps.length) * 100,
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold text-foreground">
            {done
              ? "Lab complete"
              : `Step ${stepIndex + 1} of ${lab.steps.length}`}
          </span>
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold text-muted hover:text-foreground"
          >
            Start over
          </button>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-surface"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Lab progress"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <ol className="flex flex-col gap-2">
          {lab.steps.map((s, i) => {
            const state =
              i < stepIndex ? "done" : i === stepIndex ? "current" : "todo";
            return (
              <li
                key={s.title}
                className={`rounded-[14px] border p-3 text-sm ${
                  state === "current"
                    ? "border-accent bg-surface"
                    : "border-border bg-background"
                } ${state === "todo" ? "opacity-60" : ""} ${state === "current" ? "" : "hidden xl:block"}`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      state === "done"
                        ? "bg-success text-white"
                        : state === "current"
                          ? "bg-accent text-accent-foreground"
                          : "border border-border text-muted"
                    }`}
                    aria-hidden="true"
                  >
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <div className="flex min-w-0 flex-col gap-2">
                    <span
                      className={`font-semibold ${state === "done" ? "text-muted line-through decoration-1" : "text-foreground"}`}
                    >
                      {s.title}
                    </span>
                    {state === "current" && (
                      <>
                        <p className="text-foreground/80">
                          <Rich text={s.instructions} />
                        </p>
                        {hintFor === i ? (
                          <div className="flex items-start gap-2">
                            <code className="min-w-0 flex-1 whitespace-pre-wrap break-words rounded-lg bg-[#0b1020] px-3 py-2 font-mono text-xs text-[#e2e8f0]">
                              {s.hint}
                            </code>
                            <button
                              type="button"
                              onClick={() => onUseHint(s.hint)}
                              className="shrink-0 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-background"
                            >
                              Use it
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setHintFor(i)}
                            className="self-start text-xs font-semibold text-accent hover:text-accent-hover"
                          >
                            Stuck? Show me an example
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="flex min-w-0 flex-col gap-3">
          {justPassed && !done && (
            <p
              className="rounded-[12px] border border-success/40 bg-success/10 px-3 py-2 text-sm text-success"
              aria-live="polite"
            >
              ✓ Step done. {justPassed}
            </p>
          )}
          {done && (
            <div
              className="flex flex-col gap-3 rounded-[14px] border border-success/40 bg-success/10 p-4"
              aria-live="polite"
            >
              <p className="text-base font-semibold text-foreground">
                {lab.doneTitle}
              </p>
              <p className="text-sm text-foreground/80">
                <Rich text={lab.doneBody} />
              </p>
              <div className="flex flex-wrap gap-3">
                {courseHref && (
                  <Link
                    href={courseHref}
                    className="inline-flex min-h-10 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
                  >
                    {courseLabel ?? "Continue the course"}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex min-h-10 items-center rounded-[10px] border border-border px-4 text-sm font-semibold hover:bg-background"
                >
                  Practise again
                </button>
              </div>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
