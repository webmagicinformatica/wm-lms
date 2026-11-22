"use client";

import { Fragment, useEffect, useRef, useState } from "react";

import { LabShell, loadSaved, saveInputs } from "@/components/sim/lab-shell";
import {
  analyze,
  PromptSim,
  type ChatMessage,
  type PromptFeatures,
} from "@/lib/sim/prompt-sim";
import type { PromptLabDef } from "@/lib/sim/types";

const CHECKLIST: [keyof PromptFeatures, string, string][] = [
  ["role", "Role", 'Who should the AI be? e.g. "You are a career coach"'],
  ["task", "Task", "What should it do? e.g. write, explain, plan"],
  ["context", "Context", "Details: who, when, why"],
  ["tone", "Tone", "How it should sound: polite, friendly, formal"],
  ["length", "Length", "How long: short, 100 words, 5 bullets"],
  ["format", "Format", "Shape of the answer: table, bullets, steps"],
];

function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** Tiny markdown: paragraphs, "- " / "1. " lists, | tables |, **bold**. */
function AnswerText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2.5">
      {text.split(/\n{2,}/).map((block, bi) => {
        const lines = block.split("\n");
        if (lines.every((l) => l.trim().startsWith("|"))) {
          const rows = lines
            .filter((l) => !/^\|\s*-/.test(l.trim()))
            .map((l) =>
              l
                .trim()
                .replace(/^\||\|$/g, "")
                .split("|")
                .map((c) => c.trim()),
            );
          return (
            <div
              key={bi}
              className="overflow-x-auto rounded-lg border border-border"
            >
              <table className="w-full text-left text-[13px]">
                <thead className="bg-background">
                  <tr>
                    {rows[0].map((c, i) => (
                      <th key={i} className="whitespace-nowrap px-2.5 py-1.5 font-semibold">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(1).map((r, ri) => (
                    <tr key={ri} className="border-t border-border align-top">
                      {r.map((c, i) => (
                        <td key={i} className="px-2.5 py-1.5">
                          {inline(c)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (lines.every((l) => /^(\s*[-•]|\s*\d+\.)\s/.test(l))) {
          const ordered = /^\s*\d+\./.test(lines[0]);
          const items = lines.map((l) => l.replace(/^\s*([-•]|\d+\.)\s+/, ""));
          const List = ordered ? "ol" : "ul";
          return (
            <List
              key={bi}
              className={`flex flex-col gap-1.5 pl-5 ${ordered ? "list-decimal" : "list-disc"}`}
            >
              {items.map((it, i) => (
                <li key={i}>{inline(it)}</li>
              ))}
            </List>
          );
        }
        return (
          <p key={bi} className="whitespace-pre-line">
            {inline(block)}
          </p>
        );
      })}
    </div>
  );
}

/**
 * Prompt-writing lab: steps (LabShell) + a practice AI chat (PromptSim, all
 * in the browser) with a live "prompt checklist" that lights up as the
 * learner adds a role, context, tone, length and format.
 */
export function PromptLab({
  lab,
  courseHref,
  courseLabel,
}: {
  lab: PromptLabDef;
  courseHref?: string;
  courseLabel?: string;
}) {
  const simRef = useRef(new PromptSim());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [inputs, setInputs] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [justPassed, setJustPassed] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const restoredRef = useRef(false);

  function apply(prompt: string, fromStep: number) {
    const sim = simRef.current;
    const { event } = sim.send(prompt);
    let next = fromStep;
    const passed: string[] = [];
    while (next < lab.steps.length && lab.steps[next].check(sim, event)) {
      passed.push(lab.steps[next].explain);
      next += 1;
    }
    return { next, passed };
  }

  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const saved = loadSaved(lab.slug);
    let idx = 0;
    for (const p of saved) idx = apply(p, idx).next;
    setStepIndex(idx);
    setInputs(saved);
    setMessages([...simRef.current.messages]);
    setRestored(saved.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, thinking]);

  function send() {
    const prompt = draft.trim();
    if (!prompt || thinking) return;
    setDraft("");
    setMessages((prev) => [...prev, { from: "you", text: prompt }]);
    setThinking(true);
    const nextInputs = [...inputs, prompt];
    setInputs(nextInputs);
    saveInputs(lab.slug, nextInputs);
    // A short pause so it reads like a reply rather than an instant swap.
    window.setTimeout(() => {
      const { next, passed } = apply(prompt, stepIndex);
      setMessages([...simRef.current.messages]);
      setThinking(false);
      if (next !== stepIndex) {
        setStepIndex(next);
        setJustPassed(passed[passed.length - 1] ?? null);
      }
    }, 700);
  }

  function reset() {
    simRef.current = new PromptSim();
    setMessages([]);
    setStepIndex(0);
    setInputs([]);
    setJustPassed(null);
    setRestored(false);
    saveInputs(lab.slug, []);
    inputRef.current?.focus();
  }

  const live = analyze(draft);

  return (
    <LabShell
      lab={lab}
      stepIndex={stepIndex}
      justPassed={justPassed}
      onUseHint={(hint) => {
        setDraft(hint);
        inputRef.current?.focus();
      }}
      onReset={reset}
      courseHref={courseHref}
      courseLabel={courseLabel}
    >
      <div className="flex h-[560px] flex-col overflow-hidden rounded-[14px] border border-border bg-surface shadow-lg">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground"
            aria-hidden="true"
          >
            AI
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="text-sm font-semibold text-foreground">
              Practice assistant
            </span>
            <span className="text-xs text-muted">
              Simulated AI for practising prompts
            </span>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
          role="log"
          aria-live="polite"
          aria-label="Chat"
        >
          {messages.length === 0 && (
            <div className="m-auto flex max-w-sm flex-col items-center gap-2 text-center text-sm text-muted">
              <span className="text-3xl" aria-hidden="true">
                💬
              </span>
              <p>
                Type a prompt below and press{" "}
                <strong className="text-foreground">Send</strong>. Watch the
                checklist under the box light up as your prompt gets better.
              </p>
            </div>
          )}
          {restored && messages.length > 0 && (
            <p className="text-center text-xs text-muted">
              Welcome back: your conversation and progress were restored.
            </p>
          )}
          {messages.map((m, i) =>
            m.from === "you" ? (
              <div
                key={i}
                className="ml-8 self-end rounded-2xl rounded-br-md bg-accent px-3.5 py-2.5 text-sm text-accent-foreground [overflow-wrap:anywhere]"
              >
                {m.text}
              </div>
            ) : (
              <div key={i} className="mr-4 flex flex-col gap-1.5 self-start">
                <div className="rounded-2xl rounded-bl-md border border-border bg-background px-3.5 py-2.5 text-sm text-foreground [overflow-wrap:anywhere]">
                  <AnswerText text={m.text} />
                </div>
                {m.coach && (
                  <p className="px-1 text-xs text-muted">💡 {m.coach}</p>
                )}
              </div>
            ),
          )}
          {thinking && (
            <div className="self-start rounded-2xl rounded-bl-md border border-border bg-background px-3.5 py-2.5 text-sm text-muted">
              <span
                className="inline-flex gap-1"
                aria-label="Assistant is typing"
              >
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" />
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-border p-3">
          <div className="flex items-end gap-2">
            <label htmlFor="sim-prompt-input" className="sr-only">
              Your prompt
            </label>
            <textarea
              id="sim-prompt-input"
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={2}
              maxLength={600}
              placeholder="Write your prompt…"
              className="min-h-[52px] min-w-0 flex-1 resize-none rounded-[10px] border border-border bg-background px-3 py-2 text-[16px] text-foreground placeholder:text-muted focus:border-accent focus:outline-none sm:text-sm"
            />
            <button
              type="button"
              onClick={send}
              disabled={!draft.trim() || thinking}
              className="inline-flex min-h-[52px] items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              Send
            </button>
          </div>
          <ul className="flex flex-wrap gap-1.5" aria-label="Prompt checklist">
            {CHECKLIST.map(([key, label, tip]) => (
              <li
                key={key}
                title={tip}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                  live[key]
                    ? "border-success/50 bg-success/15 text-success"
                    : "border-border text-muted"
                }`}
              >
                {live[key] ? "✓ " : ""}
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="text-xs text-muted">
        This practice assistant is a simulation: its answers are built to show
        how each part of a prompt changes the result. Try the same prompts in
        ChatGPT, Gemini, Claude or Copilot afterwards.
      </p>
    </LabShell>
  );
}
