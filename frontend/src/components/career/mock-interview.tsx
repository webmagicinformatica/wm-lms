"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { answerInterviewAction, finishInterviewAction, startInterviewAction } from "@/app/student/applications/actions";
import type { Interview } from "@/lib/career-tools";

function tone(score: number, max: number) {
  const pct = score / max;
  if (pct >= 0.75) return "text-emerald-700 dark:text-emerald-400";
  if (pct >= 0.5) return "text-amber-700 dark:text-amber-300";
  return "text-red-700 dark:text-red-400";
}

export function StartRoleInterview({ suggestions, initialRole }: { suggestions: string[]; initialRole?: string }) {
  const router = useRouter();
  const [role, setRole] = useState(initialRole || suggestions[0] || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (role.trim().length < 3) return;
    setBusy(true);
    setError("");
    const r = await startInterviewAction({ role: role.trim() });
    if (r.ok) router.push(`/student/interviews/${r.data.id}`);
    else {
      setBusy(false);
      setError(r.error);
    }
  }

  return (
    <form onSubmit={start} className="flex flex-col gap-2">
      <label htmlFor="iv-role" className="text-sm font-medium">Role</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="iv-role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          maxLength={200}
          placeholder="e.g. Junior DevOps Engineer, AWS Cloud Engineer"
          className="min-h-11 flex-1 rounded-lg border border-border bg-background px-3 text-base sm:text-sm"
        />
        <button
          type="submit"
          disabled={busy || role.trim().length < 3}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
        >
          {busy ? "Preparing questions…" : "Start interview"}
        </button>
      </div>
      {suggestions.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => setRole(s)} className="rounded-full border border-border px-3 py-1 text-xs hover:border-accent/60">
              {s}
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

export function MockInterview({ initial }: { initial: Interview }) {
  const router = useRouter();
  const [iv, setIv] = useState(initial);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState<"" | "answer" | "finish">("");
  const [error, setError] = useState("");

  const current = iv.answers.length;
  const total = iv.questions.length;
  const q = iv.questions[current];
  const last = iv.answers[current - 1];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!answer.trim()) return;
    setBusy("answer");
    setError("");
    const r = await answerInterviewAction(iv.id, answer.trim());
    setBusy("");
    if (!r.ok) return setError(r.error);
    setIv(r.data);
    setAnswer("");
  }

  async function finish() {
    setBusy("finish");
    const r = await finishInterviewAction(iv.id);
    setBusy("");
    if (!r.ok) return setError(r.error);
    if (r.data === null) router.push("/student/interviews");
    else setIv(r.data);
  }

  if (iv.status === "completed") {
    return (
      <div className="flex flex-col gap-5">
        <section className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-6">
          <p className="text-sm text-muted">{iv.role_title}</p>
          <p className={`text-4xl font-bold tabular-nums ${tone(iv.overall_score ?? 0, 100)}`}>
            {iv.overall_score ?? 0}<span className="text-lg text-muted">/100</span>
          </p>
          {iv.summary && <p className="text-sm text-foreground">{iv.summary}</p>}
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            {iv.strengths.length > 0 && (
              <div>
                <p className="text-sm font-semibold">Strengths</p>
                <ul className="mt-1 list-disc pl-5 text-sm">{iv.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
            )}
            {iv.improvements.length > 0 && (
              <div>
                <p className="text-sm font-semibold">Work on next</p>
                <ul className="mt-1 list-disc pl-5 text-sm">{iv.improvements.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-sm">
            <Link href="/student/interviews" className="font-semibold text-accent hover:text-accent-hover">Start another interview →</Link>
            {iv.job_slug && (
              <Link href={`/jobs/${iv.job_slug}/readiness`} className="font-semibold text-accent hover:text-accent-hover">Back to the job →</Link>
            )}
          </div>
        </section>
        <ol className="flex flex-col gap-3">
          {iv.answers.map((a, i) => (
            <li key={i} className="rounded-xl border border-border bg-surface p-4">
              <details>
                <summary className="flex cursor-pointer items-start justify-between gap-3">
                  <span className="text-sm font-medium">{i + 1}. {iv.questions[i]?.question}</span>
                  <span className={`shrink-0 text-sm font-semibold tabular-nums ${tone(a.score, 10)}`}>{a.score}/10</span>
                </summary>
                <div className="mt-3 flex flex-col gap-2 text-sm">
                  <p><strong>Your answer:</strong> <span className="whitespace-pre-line">{a.answer}</span></p>
                  <p><strong>Feedback:</strong> {a.feedback}</p>
                  <p className="text-muted"><strong className="text-foreground">A strong answer:</strong> {a.strong_answer}</p>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-border" aria-hidden>
          <div className="h-full bg-accent transition-all" style={{ width: `${(current / total) * 100}%` }} />
        </div>
        <span className="text-sm tabular-nums text-muted">Question {current + 1} of {total}</span>
      </div>

      {last && (
        <section className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4 text-sm" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold">Previous answer</p>
            <span className={`font-semibold tabular-nums ${tone(last.score, 10)}`}>{last.score}/10</span>
          </div>
          <p>{last.feedback}</p>
          <details>
            <summary className="cursor-pointer text-accent">What a strong answer looks like</summary>
            <p className="mt-1 text-muted">{last.strong_answer}</p>
          </details>
        </section>
      )}

      {q && (
        <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
          {q.skill && <span className="w-fit rounded-full bg-background px-2 py-0.5 text-xs text-muted">{q.skill}</span>}
          <p className="text-lg font-semibold text-foreground">{q.question}</p>
          <label htmlFor="iv-answer" className="sr-only">Your answer</label>
          <textarea
            id="iv-answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={8}
            maxLength={5000}
            placeholder="Answer as you would in the interview. Be specific: what you did, how, and the result."
            className="w-full rounded-lg border border-border bg-background p-3 text-base sm:text-sm"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={busy !== "" || !answer.trim()}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
            >
              {busy === "answer" ? "Scoring…" : current + 1 === total ? "Submit and finish" : "Submit answer"}
            </button>
            <button
              type="button"
              onClick={finish}
              disabled={busy !== ""}
              className="text-sm text-muted hover:text-foreground disabled:opacity-60"
            >
              {busy === "finish" ? "Finishing…" : current === 0 ? "Discard" : "End interview now"}
            </button>
            <span className="text-xs text-muted">{answer.length}/5000</span>
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </form>
      )}
    </div>
  );
}
