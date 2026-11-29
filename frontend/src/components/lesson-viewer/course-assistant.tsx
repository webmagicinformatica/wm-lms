"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { askAssistantAction, type AssistantAnswer } from "@/app/courses/[slug]/assistant-actions";
import { miniMarkdown } from "@/lib/mini-markdown";

type Turn = { question: string; answer?: AssistantAnswer; error?: string };

/** Window event that asks the assistant a question: `new CustomEvent(ASK_AI_EVENT, { detail: { question } })`. */
export const ASK_AI_EVENT = "lesson:ask-ai";

/** "Ask AI" tab on lesson pages: questions answered from this course's own
 * material, with links to the lessons, labs or quizzes used. */
export function CourseAssistant({
  courseId,
  currentItemId,
  initialRemaining,
}: {
  courseId: string;
  currentItemId: string;
  initialRemaining: number;
}) {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(initialRemaining);

  const busyRef = useRef(false);
  const pendingRef = useRef<string | null>(null);
  const remainingRef = useRef(initialRemaining);

  async function send(raw: string) {
    const q = raw.trim();
    if (q.length < 3) return;
    if (busyRef.current) {
      pendingRef.current = q; // asked while an answer is on its way: send it next
      return;
    }
    if (remainingRef.current <= 0) {
      setTurns((t) => [...t, { question: q, error: "You've used today's AI questions. They reset at midnight." }]);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setQuestion("");
    setTurns((t) => [...t, { question: q }]);
    const result = await askAssistantAction(courseId, q, currentItemId);
    setTurns((t) => {
      const next = [...t];
      next[next.length - 1] = result.ok ? { question: q, answer: result.data } : { question: q, error: result.error };
      return next;
    });
    if (result.ok) {
      setRemaining(result.data.remaining_today);
      remainingRef.current = result.data.remaining_today;
    }
    setBusy(false);
    busyRef.current = false;
    const next = pendingRef.current;
    pendingRef.current = null;
    if (next) void send(next);
  }

  function ask(e: React.FormEvent) {
    e.preventDefault();
    void send(question);
  }

  // Starter questions from the Ask AI card above the tabs (ASK_AI_EVENT).
  useEffect(() => {
    function onAsk(e: Event) {
      const q = (e as CustomEvent<{ question?: string }>).detail?.question;
      if (q) void send(q);
    }
    window.addEventListener(ASK_AI_EVENT, onAsk);
    return () => window.removeEventListener(ASK_AI_EVENT, onAsk);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Ask anything about this course. Answers come only from the course&apos;s lessons, labs and quizzes, with links
        to where it&apos;s covered. AI can make mistakes, so check the linked lesson.
      </p>

      {turns.map((turn, i) => (
        <div key={i} className="flex flex-col gap-2">
          <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-accent/15 px-4 py-2 text-sm text-foreground">
            {turn.question}
          </p>
          {turn.answer ? (
            <div className="flex max-w-[95%] flex-col gap-2 rounded-2xl rounded-bl-sm border border-border bg-surface px-4 py-3">
              <div
                className="prose prose-sm max-w-none dark:prose-invert prose-code:before:content-none prose-code:after:content-none"
                dangerouslySetInnerHTML={{ __html: miniMarkdown(turn.answer.answer) }}
              />
              {turn.answer.sources.length > 0 && (
                <ul className="flex flex-col gap-1 border-t border-border pt-2 text-xs">
                  {turn.answer.sources.map((s, n) => (
                    <li key={s.url}>
                      <Link href={s.url} className="text-accent hover:text-accent-hover hover:underline">
                        [{n + 1}] {s.title}
                      </Link>{" "}
                      <span className="text-muted">({s.kind})</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : turn.error ? (
            <p role="alert" className="text-sm text-red-600">{turn.error}</p>
          ) : (
            <p className="text-sm text-muted" aria-live="polite">Looking through the course…</p>
          )}
        </div>
      ))}

      <form onSubmit={ask} className="flex flex-col gap-2">
        <label htmlFor="assistant-q" className="sr-only">Your question</label>
        <textarea
          id="assistant-q"
          rows={2}
          maxLength={1000}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              (e.currentTarget.form as HTMLFormElement).requestSubmit();
            }
          }}
          placeholder={remaining > 0 ? "e.g. What's the difference between an image and a container?" : "No questions left today"}
          disabled={remaining <= 0}
          className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-base text-foreground placeholder:text-muted focus:border-accent focus:outline-none sm:text-sm"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted">{remaining} question{remaining === 1 ? "" : "s"} left today</span>
          <button
            type="submit"
            disabled={busy || remaining <= 0 || question.trim().length < 3}
            className="inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
          >
            {busy ? "Thinking…" : "Ask"}
          </button>
        </div>
      </form>
    </div>
  );
}
