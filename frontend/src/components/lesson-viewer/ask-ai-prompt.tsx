"use client";

import { ASK_AI_EVENT } from "@/components/lesson-viewer/course-assistant";
import { OPEN_TAB_EVENT } from "@/components/lesson-viewer/lesson-tabs";
import { SparkleIcon } from "@/components/ui/icons";

const STARTERS = ["Explain this lesson simply", "Give me a real-world example", "Quiz me on this lesson"];

function openAssistant(question?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_TAB_EVENT, { detail: { id: "assistant" } }));
  if (question) {
    // Let the tab panel become visible before the question is sent.
    window.setTimeout(() => window.dispatchEvent(new CustomEvent(ASK_AI_EVENT, { detail: { question } })), 50);
  }
}

/**
 * Makes the AI assistant hard to miss on lesson pages (owner feedback: a tab
 * alone is easy to overlook): a card under the lesson title with one-tap
 * starter questions, and a floating "Ask AI" button. Both open the "assistant"
 * tab; for learners without Premium that tab is the locked preview, so the
 * starters only open it (no question is sent).
 */
export function AskAiPrompt({ lessonTitle, locked }: { lessonTitle: string; locked: boolean }) {
  return (
    <>
      <section
        aria-label="Ask the AI assistant"
        className="flex flex-col gap-3 rounded-2xl border border-accent/40 bg-gradient-to-r from-accent/15 via-surface to-surface p-4 2xl:flex-row 2xl:items-center 2xl:gap-4"
      >
        <div className="flex min-w-0 items-start gap-3 2xl:flex-1">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <SparkleIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold leading-snug text-foreground">
              Stuck on “{lessonTitle}”? Ask the AI tutor
              {locked && (
                <span className="ml-2 rounded-full bg-accent/20 px-2 py-0.5 align-middle text-[11px] font-semibold uppercase tracking-wide text-accent">
                  Premium
                </span>
              )}
            </p>
            <p className="text-sm text-muted">Answers come from this course&apos;s own lessons, with links to where it&apos;s covered.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {STARTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => openAssistant(locked ? undefined : s)}
              className="min-h-9 rounded-full border border-accent/40 bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-accent hover:bg-accent/10"
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      <button
        type="button"
        onClick={() => openAssistant()}
        className="fixed bottom-5 right-5 z-40 inline-flex [body[data-lesson-tab=assistant]_&]:hidden min-h-12 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-lg shadow-black/20 transition-transform hover:scale-105 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      >
        <SparkleIcon className="h-4 w-4" />
        Ask AI
        {locked && (
          <>
            <span aria-hidden="true" className="text-xs">🔒</span>
            <span className="sr-only">(Premium)</span>
          </>
        )}
      </button>
    </>
  );
}
