"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { startPathProposalAction } from "@/app/admin/learning-paths/ai-actions";
import { BTN_PRIMARY } from "@/components/admin/course-studio/ui";
import { FIELD } from "@/components/admin/path-ai/parts";
import { SparkleIcon } from "@/components/ui/icons";
import { LEVELS, type JobLevel } from "@/lib/course-studio";
import { KIND_META, reviewHref, type PathKind } from "@/lib/path-ai";

const COPY: Record<PathKind, { placeholder: string; audience: string; intro: string }> = {
  path: {
    placeholder: "e.g. DevOps engineer, from Linux basics to Kubernetes",
    audience: "e.g. Freshers and support engineers moving into DevOps",
    intro:
      "Describe the goal. The AI picks published and coming-soon courses, orders them in stages and writes the page copy. It also lists courses we don't have yet.",
  },
  certification: {
    placeholder: "e.g. AWS Solutions Architect Associate (SAA-C03)",
    audience: "e.g. Developers with a year of AWS who want the associate exam",
    intro:
      "Name the exam. The AI fills in the exam facts and domains, picks the courses that prepare for it and writes the page copy. It also lists courses we don't have yet.",
  },
};

/** "Start with AI" on New learning path / New certification: goal, audience, level. */
export function StartWithAiForm({
  kind,
  defaultGoal = "",
  compact = false,
}: {
  kind: PathKind;
  defaultGoal?: string;
  /** Without the header (used for "Try again" on a failed proposal). */
  compact?: boolean;
}) {
  const router = useRouter();
  const id = useId();
  const [goal, setGoal] = useState(defaultGoal);
  const [audience, setAudience] = useState("");
  const [level, setLevel] = useState<JobLevel | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const copy = COPY[kind];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await startPathProposalAction({
      kind,
      action: "build",
      goal,
      audience,
      ...(level ? { level } : {}),
    });
    if (!r.ok) {
      setBusy(false);
      setError(r.error);
      return;
    }
    router.push(reviewHref(kind, r.data.id));
  }

  return (
    <form
      onSubmit={submit}
      aria-labelledby={compact ? undefined : `${id}-title`}
      aria-label={compact ? "Try again with AI" : undefined}
      className="flex min-w-0 flex-col gap-4 rounded-xl border border-accent/40 bg-surface p-4 shadow-sm sm:p-5"
    >
      {!compact && (
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15">
            <SparkleIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="text-base font-semibold">
              Start with AI
            </h2>
            <p className="text-sm text-muted">{copy.intro}</p>
          </div>
        </div>
      )}

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">{kind === "certification" ? "Exam or goal" : "Goal"}</span>
        <input
          className={FIELD}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          required
          minLength={3}
          maxLength={300}
          placeholder={copy.placeholder}
        />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Who it&apos;s for (optional)</span>
          <input
            className={FIELD}
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            maxLength={500}
            placeholder={copy.audience}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Level (optional)</span>
          <select className={FIELD} value={level} onChange={(e) => setLevel(e.target.value as JobLevel | "")}>
            <option value="">Let the AI decide</option>
            {LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button type="submit" disabled={busy || goal.trim().length < 3} className={`${BTN_PRIMARY} sm:w-fit`}>
          <SparkleIcon className="h-4 w-4" />
          {busy ? "Starting…" : compact ? "Try again" : "Draft with AI"}
        </button>
        <span className="text-xs text-muted">
          Nothing is saved until you review it and press Create. The {KIND_META[kind].noun} starts as a draft.
        </span>
      </div>
    </form>
  );
}
