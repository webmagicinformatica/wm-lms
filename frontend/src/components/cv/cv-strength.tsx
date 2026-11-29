"use client";

import { useState } from "react";

import { ChevronDownIcon, ChevronRightIcon } from "@/components/ui/icons";
import { cvScore, type CvCheck, type CvSectionId } from "@/lib/cv";

function band(score: number) {
  if (score >= 85) return { label: "Excellent", color: "#10b981" };
  if (score >= 65) return { label: "Good", color: "#22c55e" };
  if (score >= 40) return { label: "Getting there", color: "#f59e0b" };
  return { label: "Needs work", color: "#ef4444" };
}

/** CV strength meter: a score ring, the top 3 fixes (each jumps to its section) and the full checklist on demand. */
export function CvStrength({ checks, onJump }: { checks: CvCheck[]; onJump: (s: CvSectionId) => void }) {
  const [all, setAll] = useState(false);
  const score = cvScore(checks);
  const { label, color } = band(score);
  const todo = checks.filter((c) => !c.ok).sort((a, b) => b.points - a.points);
  const r = 22;
  const circ = 2 * Math.PI * r;

  return (
    <section aria-labelledby="cv-strength-h" className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-4">
        <div className="relative h-14 w-14 shrink-0">
          <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90" aria-hidden>
            <circle cx="28" cy="28" r={r} fill="none" strokeWidth="6" className="stroke-border" />
            <circle
              cx="28"
              cy="28"
              r={r}
              fill="none"
              strokeWidth="6"
              strokeLinecap="round"
              stroke={color}
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - score / 100)}
              className="transition-[stroke-dashoffset] duration-500"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums">{score}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="cv-strength-h" className="text-sm font-semibold">
            CV strength: <span style={{ color }}>{label}</span>
          </h2>
          <div
            role="meter"
            aria-label="CV strength"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={score}
            aria-valuetext={`${score} out of 100, ${label}`}
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-border"
          >
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${score}%`, background: color }} />
          </div>
          <p className="mt-1.5 text-xs text-muted">
            {todo.length ? `${todo.length} quick win${todo.length === 1 ? "" : "s"} left` : "Everything recruiters look for is there."}
          </p>
        </div>
      </div>

      {todo.length > 0 && (
        <ol className="mt-4 flex flex-col gap-1.5">
          {todo.slice(0, 3).map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onJump(c.section)}
                className="group flex w-full items-start gap-3 rounded-xl bg-background/60 px-3 py-2.5 text-left text-sm ring-1 ring-border transition hover:ring-accent/50"
              >
                <span className="mt-0.5 shrink-0 rounded-md bg-amber-500/15 px-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-400">+{c.points}</span>
                <span className="flex-1">{c.fix}</span>
                <ChevronRightIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
              </button>
            </li>
          ))}
        </ol>
      )}

      <button
        type="button"
        aria-expanded={all}
        onClick={() => setAll(!all)}
        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-foreground"
      >
        {all ? "Hide checklist" : "See all checks"}
        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${all ? "rotate-180" : ""}`} />
      </button>
      {all && (
        <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
          {checks.map((c) => (
            <li key={c.id} className={`flex items-center gap-2 ${c.ok ? "text-foreground" : "text-muted"}`}>
              <span
                aria-hidden
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                  c.ok ? "bg-emerald-500 text-white" : "ring-1 ring-border"
                }`}
              >
                {c.ok ? "✓" : ""}
              </span>
              <span>{c.label}</span>
              <span className="sr-only">{c.ok ? "done" : "to do"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
