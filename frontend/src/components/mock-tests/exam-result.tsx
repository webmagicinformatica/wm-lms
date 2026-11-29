import Link from "next/link";
import { Suspense } from "react";

import type { MockAttempt } from "@/lib/mock-tests";
import { StartExamButton } from "@/components/mock-tests/start-exam-button";
import { DomainBars, QuestionReview } from "@/components/mock-tests/question-review";
import { StudyPlanLocked, StudyPlanSection, StudyPlanSkeleton } from "@/components/mock-tests/study-plan";
import { TutorButton } from "@/components/mock-tests/tutor-button";

function duration(fromIso: string, toIso: string) {
  const mins = Math.max(1, Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60000));
  return mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`;
}

function weakestDomain(rows: MockAttempt["domain_results"]): string | null {
  const scored = (rows ?? []).filter((d) => d.total > 0);
  if (scored.length === 0) return null;
  return scored.reduce((a, b) => (b.correct / b.total < a.correct / a.total ? b : a)).domain;
}

/** The scored attempt: headline result, per-domain breakdown, the study plan
 * (Premium), then every question with the learner's answer, the correct one,
 * why, and the AI tutor (Premium). `upsell` is the Premium prompt the page
 * passes for learners without Premium, shown right after the score. */
export function ExamResult({
  attempt,
  filter,
  upsell,
}: {
  attempt: MockAttempt;
  filter: "all" | "wrong";
  upsell?: React.ReactNode;
}) {
  const results = attempt.results ?? [];
  const shown = filter === "wrong" ? results.filter((r) => !r.is_correct) : results;
  const wrongCount = results.filter((r) => !r.is_correct).length;
  const passed = !!attempt.passed;

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-4xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/mock-tests/${attempt.certification_slug}`} className="text-sm text-muted hover:text-foreground">
          ← {attempt.exam_code} mock tests
        </Link>
        <StartExamButton examId={attempt.exam_id} resumeAttemptId={null} retake />
      </div>

      <section
        className={`flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${
          passed ? "border-emerald-500/40 bg-emerald-500/10" : "border-red-500/40 bg-red-500/10"
        }`}
      >
        <div>
          <p className="text-sm font-semibold text-muted">{attempt.exam_title}</p>
          <h1 className={`text-3xl font-bold ${passed ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
            {passed ? "Pass" : "Not yet"} · {attempt.percent}%
          </h1>
          <p className="mt-1 text-sm text-foreground">
            {attempt.score} of {attempt.total} correct · pass mark {attempt.pass_percent}% · finished in{" "}
            {duration(attempt.started_at, attempt.submitted_at ?? attempt.deadline_at)}
          </p>
        </div>
        <div className="rounded-xl bg-surface px-5 py-3 text-center">
          <p className="text-3xl font-bold tabular-nums text-foreground">{attempt.scaled_score}</p>
          <p className="text-xs text-muted">Scaled score (est.) · pass 720</p>
        </div>
      </section>

      {upsell}

      {attempt.domain_results && attempt.domain_results.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-foreground">Results by domain</h2>
          <DomainBars rows={attempt.domain_results} passPercent={attempt.pass_percent} />
          <p className="text-xs text-muted">Domains under {attempt.pass_percent}% are the ones to study next.</p>
        </section>
      )}

      {attempt.study_plan === "available" && (
        <Suspense fallback={<StudyPlanSkeleton />}>
          <StudyPlanSection attemptId={attempt.id} />
        </Suspense>
      )}
      {attempt.study_plan === "locked" && <StudyPlanLocked weakest={weakestDomain(attempt.domain_results)} />}

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-foreground">Answers and explanations</h2>
          <div className="flex gap-1 rounded-lg border border-border p-1 text-sm">
            <Link
              href="?show=all"
              scroll={false}
              className={`rounded-md px-3 py-1 ${filter === "all" ? "bg-accent text-accent-foreground" : "text-muted"}`}
            >
              All ({results.length})
            </Link>
            <Link
              href="?show=wrong"
              scroll={false}
              className={`rounded-md px-3 py-1 ${filter === "wrong" ? "bg-accent text-accent-foreground" : "text-muted"}`}
            >
              Incorrect ({wrongCount})
            </Link>
          </div>
        </div>

        <ol className="flex flex-col gap-4">
          {shown.map((r) => (
            <li key={r.id}>
              <QuestionReview
                q={r}
                label={`Question ${results.indexOf(r) + 1}`}
                footer={attempt.tutor ? <TutorButton attemptId={attempt.id} questionId={r.id} state={attempt.tutor} /> : null}
              />
            </li>
          ))}
        </ol>
        {shown.length === 0 && <p className="text-sm text-muted">No incorrect answers. Great work!</p>}
      </section>
    </main>
  );
}
