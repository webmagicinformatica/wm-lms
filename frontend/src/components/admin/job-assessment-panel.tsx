"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { regenerateAssessmentAction } from "@/app/admin/jobs/actions";

type Assessment = {
  status: "none" | "pending" | "ready" | "failed";
  error?: string | null;
  generated_by?: string | null;
  questions?: { skill: string; prompt: string; options: string[]; correct: number }[];
  interview_questions?: { question: string }[];
};

const LABEL = { none: "Not generated", pending: "Generating…", ready: "Ready", failed: "Failed" };

/** Admin view of a job's AI readiness assessment: status, preview, regenerate. */
export function JobAssessmentPanel({ jobId, assessment }: { jobId: string; assessment: Assessment }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">AI readiness assessment</h2>
          <p className="text-xs text-muted">
            Generated automatically when the job is published or its title, description or skills change. Learners see
            it on the job&apos;s &quot;Am I eligible?&quot; page (Premium).
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await regenerateAssessmentAction(jobId);
            setTimeout(() => {
              setBusy(false);
              router.refresh();
            }, 4000);
          }}
          className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-background disabled:opacity-60"
        >
          {busy ? "Regenerating…" : assessment.status === "none" ? "Generate" : "Regenerate"}
        </button>
      </div>
      <p className="text-sm">
        Status: <strong>{LABEL[assessment.status]}</strong>
        {assessment.generated_by && <span className="text-muted"> · by {assessment.generated_by}</span>}
      </p>
      {assessment.error && <p className="text-sm text-red-600">{assessment.error}</p>}
      {assessment.status === "ready" && (
        <details>
          <summary className="cursor-pointer text-sm text-accent">
            Preview {assessment.questions?.length} questions and {assessment.interview_questions?.length} interview questions
          </summary>
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-sm">
            {assessment.questions?.map((q, i) => (
              <li key={i}>
                {q.prompt} <span className="text-xs text-muted">({q.skill}; answer: {"ABCD"[q.correct]})</span>
              </li>
            ))}
          </ol>
          <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm text-muted">
            {assessment.interview_questions?.map((q, i) => <li key={i}>{q.question}</li>)}
          </ul>
        </details>
      )}
    </section>
  );
}
