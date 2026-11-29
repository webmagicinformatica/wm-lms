"use client";

import { useState } from "react";

import { askCoachAction } from "@/app/jobs/[slug]/readiness/actions";
import { miniMarkdown } from "@/lib/mini-markdown";

type Turn = { q: string; a?: string; error?: string };

const STARTERS = [
  "How should I prepare for this role in 2 weeks?",
  "Ask me an interview question for this job.",
  "Which of my skills should I highlight in my CV?",
];

/** AI career coach for one job: preparation plans and interview practice. */
export function JobCoach({ slug }: { slug: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(q: string) {
    if (q.trim().length < 3 || busy) return;
    setBusy(true);
    setText("");
    setTurns((t) => [...t, { q }]);
    const r = await askCoachAction(slug, q);
    setTurns((t) => {
      const n = [...t];
      n[n.length - 1] = r.ok ? { q, a: r.data.answer } : { q, error: r.error };
      return n;
    });
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-3">
      {turns.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {STARTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => ask(s)}
              className="rounded-full border border-border px-3 py-1.5 text-xs text-foreground hover:border-accent/60"
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {turns.map((t, i) => (
        <div key={i} className="flex flex-col gap-2">
          <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-accent/15 px-4 py-2 text-sm">{t.q}</p>
          {t.a ? (
            <div
              className="prose prose-sm max-w-[95%] rounded-2xl rounded-bl-sm border border-border bg-background px-4 py-3 dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: miniMarkdown(t.a) }}
            />
          ) : t.error ? (
            <p role="alert" className="text-sm text-red-600">{t.error}</p>
          ) : (
            <p className="text-sm text-muted">Thinking…</p>
          )}
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void ask(text);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <label htmlFor="coach-q" className="sr-only">Ask the coach</label>
        <input
          id="coach-q"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask about this role, or paste your answer to an interview question"
          className="min-h-11 flex-1 rounded-lg border border-border bg-background px-3 text-base sm:text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="min-h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-70"
        >
          {busy ? "…" : "Ask"}
        </button>
      </form>
    </div>
  );
}
