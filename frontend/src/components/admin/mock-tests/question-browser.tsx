"use client";

import { useMemo, useState, useTransition } from "react";

import { deleteQuestionAction, saveQuestionAction } from "@/app/admin/mock-tests/actions";
import { miniMarkdown, OPTION_HTML_CLASS } from "@/lib/mini-markdown";
import type { MockQuestionAdmin, MockQuestionInput } from "@/lib/mock-admin";
import { PencilIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";

const field = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm";
const LETTERS = "ABCDEFGH";

function Editor({
  examId,
  domains,
  initial,
  onDone,
}: {
  examId: string;
  domains: string[];
  initial: MockQuestionAdmin | null;
  onDone: (changed: boolean) => void;
}) {
  const [q, setQ] = useState<MockQuestionInput>(
    initial
      ? { type: initial.type, domain: initial.domain, prompt: initial.prompt, options: initial.options, correct: initial.correct, explanation: initial.explanation, references: initial.references }
      : { type: "single", domain: domains[0] ?? null, prompt: "", options: ["", "", "", ""], correct: [0], explanation: "", references: [] },
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function toggleCorrect(i: number) {
    if (q.type === "single") setQ({ ...q, correct: [i] });
    else setQ({ ...q, correct: q.correct.includes(i) ? q.correct.filter((x) => x !== i) : [...q.correct, i].sort() });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-accent/50 bg-background p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          Type
          <select
            className={field}
            value={q.type}
            onChange={(e) => {
              const type = e.target.value as "single" | "multiple";
              setQ({ ...q, type, correct: type === "single" ? q.correct.slice(0, 1) : q.correct });
            }}
          >
            <option value="single">One correct answer</option>
            <option value="multiple">Several correct answers</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          Exam domain
          <select className={field} value={q.domain ?? ""} onChange={(e) => setQ({ ...q, domain: e.target.value || null })}>
            {domains.length === 0 && <option value="">(none)</option>}
            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Question (Markdown: **bold**, `code`, ``` blocks)
        <textarea className={`${field} min-h-28 font-mono`} value={q.prompt} onChange={(e) => setQ({ ...q, prompt: e.target.value })} />
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-xs font-medium text-muted">Options: tick the correct {q.type === "single" ? "one" : "ones"}</legend>
        {q.options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type={q.type === "single" ? "radio" : "checkbox"}
              name="correct"
              checked={q.correct.includes(i)}
              onChange={() => toggleCorrect(i)}
              aria-label={`Option ${LETTERS[i]} is correct`}
            />
            <span className="w-4 text-xs font-semibold text-muted">{LETTERS[i]}</span>
            <input className={field} value={opt} onChange={(e) => setQ({ ...q, options: q.options.map((o, j) => (j === i ? e.target.value : o)) })} />
            <button
              type="button"
              aria-label={`Remove option ${LETTERS[i]}`}
              disabled={q.options.length <= 2}
              onClick={() =>
                setQ({
                  ...q,
                  options: q.options.filter((_, j) => j !== i),
                  correct: q.correct.filter((c) => c !== i).map((c) => (c > i ? c - 1 : c)),
                })
              }
              className="p-1 text-red-600 disabled:opacity-30"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        ))}
        {q.options.length < 8 && (
          <button type="button" className="self-start text-xs font-semibold text-accent" onClick={() => setQ({ ...q, options: [...q.options, ""] })}>
            + Add option
          </button>
        )}
      </fieldset>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Explanation (shown after the exam)
        <textarea className={`${field} min-h-20`} value={q.explanation ?? ""} onChange={(e) => setQ({ ...q, explanation: e.target.value })} />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
          onClick={() =>
            start(async () => {
              const r = await saveQuestionAction(examId, initial?.id ?? null, q);
              if (r.ok) onDone(true);
              else setError(r.error);
            })
          }
        >
          {pending ? "Saving…" : "Save question"}
        </button>
        <button type="button" className="rounded-lg border border-border px-4 py-2 text-sm" onClick={() => onDone(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export function QuestionBrowser({ examId, domains, questions }: { examId: string; domains: string[]; questions: MockQuestionAdmin[] }) {
  const [search, setSearch] = useState("");
  const [domain, setDomain] = useState("");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const shown = useMemo(() => {
    const s = search.trim().toLowerCase();
    return questions.filter(
      (q) =>
        (!domain || q.domain === domain) &&
        (!s || q.prompt.toLowerCase().includes(s) || q.options.some((o) => o.toLowerCase().includes(s))),
    );
  }, [questions, search, domain]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input className={`${field} sm:max-w-sm`} type="search" placeholder="Search questions and options" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search questions" />
        <select className={`${field} sm:max-w-xs`} value={domain} onChange={(e) => setDomain(e.target.value)} aria-label="Filter by domain">
          <option value="">All domains</option>
          {domains.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <span className="text-xs text-muted sm:ml-auto">
          Showing {shown.length} of {questions.length}
        </span>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
        >
          <PlusIcon className="h-4 w-4" /> Add question
        </button>
      </div>

      {editing === "new" && <Editor examId={examId} domains={domains} initial={null} onDone={() => setEditing(null)} />}

      <ol className="flex flex-col gap-2">
        {shown.map((q) => {
          const n = questions.indexOf(q) + 1;
          if (editing === q.id) {
            return (
              <li key={q.id}>
                <Editor examId={examId} domains={domains} initial={q} onDone={() => setEditing(null)} />
              </li>
            );
          }
          const expanded = open === q.id;
          return (
            <li key={q.id} className="rounded-xl border border-border bg-surface">
              <div className="flex items-start gap-3 p-3">
                <button type="button" onClick={() => setOpen(expanded ? null : q.id)} className="min-w-0 flex-1 text-left" aria-expanded={expanded}>
                  <span className="text-xs text-muted">
                    Q{n} · {q.domain ?? "No domain"} · {q.type === "multiple" ? `choose ${q.correct.length}` : "single answer"}
                  </span>
                  <span className={`block text-sm text-foreground ${expanded ? "" : "line-clamp-2"}`}>{q.prompt.replace(/```[\s\S]*?```/g, "[code]")}</span>
                </button>
                <button type="button" aria-label={`Edit question ${n}`} onClick={() => setEditing(q.id)} className="p-1 text-muted hover:text-accent">
                  <PencilIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete question ${n}`}
                  disabled={pending}
                  onClick={() => {
                    if (confirm(`Delete question ${n}? Learners' past results keep their score.`)) start(async () => void (await deleteQuestionAction(q.id)));
                  }}
                  className="p-1 text-muted hover:text-red-600"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
              {expanded && (
                <div className="flex flex-col gap-3 border-t border-border p-3 text-sm">
                  <div className="prose prose-sm max-w-none dark:prose-invert prose-code:before:content-none prose-code:after:content-none" dangerouslySetInnerHTML={{ __html: miniMarkdown(q.prompt) }} />
                  <ul className="flex flex-col gap-1">
                    {q.options.map((o, i) => (
                      <li key={i} className={`flex gap-2 rounded-md px-2 py-1 ${q.correct.includes(i) ? "bg-emerald-500/10 font-medium text-emerald-800 dark:text-emerald-300" : ""}`}>
                        <span className="w-4 shrink-0 font-semibold">{LETTERS[i]}</span>
                        <span className={OPTION_HTML_CLASS} dangerouslySetInnerHTML={{ __html: miniMarkdown(o) }} />
                        {q.correct.includes(i) && <span className="shrink-0 text-xs">Correct</span>}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && (
                    <div className="rounded-md bg-background p-2 text-xs">
                      <span className="font-semibold">Explanation: </span>
                      <span className="[&_p]:inline" dangerouslySetInnerHTML={{ __html: miniMarkdown(q.explanation) }} />
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
