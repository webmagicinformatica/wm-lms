"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { addCourseSkillsAction } from "@/app/student/cv/actions";
import type { AddCourseSkillsResult } from "@/lib/career";
import { CheckCircleIcon, SparkleIcon } from "@/components/ui/icons";

/**
 * Lesson Careers tab (Premium): one click adds the course's skills to the
 * learner's CV and profile, and shows an AI-suggested CV bullet to copy.
 * POST /api/cv/add-course-skills.
 */
export function AddSkillsToCv({ courseId }: { courseId: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<AddCourseSkillsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState<string | null>(null);

  function add() {
    setError(null);
    setCopyNote(null);
    startTransition(async () => {
      const r = await addCourseSkillsAction(courseId);
      if (r.ok) setResult(r.data);
      else setError(r.error);
    });
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyNote("Copied to clipboard.");
    } catch {
      setCopyNote("Couldn't copy: select the text and copy it instead.");
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
      {!result ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">Put what this course teaches on your CV and profile.</p>
          <button
            type="button"
            onClick={add}
            disabled={pending}
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
          >
            {pending ? "Adding…" : "Add this course's skills to my CV"}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3" aria-live="polite">
          {result.added.length === 0 && result.already.length === 0 && result.skipped.length === 0 && (
            <p className="text-sm text-muted">This course doesn&apos;t list any skills yet.</p>
          )}
          {result.added.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <CheckCircleIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Added to your CV and profile:
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {result.added.map((s) => (
                  <li
                    key={s}
                    className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.already.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="text-sm text-muted">Already on your CV:</p>
              <ul className="flex flex-wrap gap-1.5">
                {result.already.map((s) => (
                  <li key={s} className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs text-muted">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {result.skipped.length > 0 && (
            <p className="text-sm text-muted">
              Your CV already lists 60 skills, the most it holds, so {result.skipped.length} skill
              {result.skipped.length === 1 ? " wasn't" : "s weren't"} added to it: {result.skipped.join(", ")}. Remove
              some in the CV Builder to make room.
            </p>
          )}
          {result.suggestion && (
            <div className="flex flex-col gap-2 rounded-lg border border-accent/30 bg-accent/5 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                <SparkleIcon className="h-4 w-4" /> Suggested CV line
              </p>
              <p className="text-sm text-foreground">{result.suggestion}</p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => copy(result.suggestion ?? "")}
                  className="inline-flex min-h-9 items-center rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground hover:border-accent/60"
                >
                  Copy
                </button>
                {copyNote && (
                  <span className="text-xs text-muted" role="status">
                    {copyNote}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted">Paste it under a project or experience entry in the CV Builder if it fits.</p>
            </div>
          )}
          <Link href="/student/cv" className="w-fit text-sm font-semibold text-accent hover:text-accent-hover">
            Open CV Builder →
          </Link>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
