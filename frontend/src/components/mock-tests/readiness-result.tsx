import Link from "next/link";

import { indiaDate, scoreTone, TONE_STROKE, TONE_TEXT, type MockReadinessAttempt } from "@/lib/mock-tests";
import { DomainBars, QuestionReview } from "@/components/mock-tests/question-review";
import { StartExamButton } from "@/components/mock-tests/start-exam-button";
import { ClockIcon, LockIcon } from "@/components/ui/icons";

/** A score ring: the readiness percent against the pass mark. */
export function ReadinessRing({ percent, passPercent, size = 132 }: { percent: number; passPercent: number; size?: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const tone = scoreTone(percent, passPercent);
  const passAngle = (passPercent / 100) * 360 - 90;
  const px = 60 + r * Math.cos((passAngle * Math.PI) / 180);
  const py = 60 + r * Math.sin((passAngle * Math.PI) / 180);
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`${percent}% ready, pass mark ${passPercent}%`}>
      <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-border" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${(Math.max(percent, 1) / 100) * c} ${c}`}
        transform="rotate(-90 60 60)"
        className={TONE_STROKE[tone]}
      />
      <circle cx={px} cy={py} r="3.5" className="fill-foreground" />
      <text x="60" y="58" textAnchor="middle" className="fill-foreground text-[26px] font-bold">
        {percent}%
      </text>
      <text x="60" y="76" textAnchor="middle" className="fill-[var(--color-muted)] text-[9px]">
        pass {passPercent}%
      </text>
    </svg>
  );
}

/** The readiness check result: overall readiness, a bar per domain, three
 * questions reviewed with explanations, the rest locked. `nudge` is the
 * page's one Premium prompt (learners without access to the full exams). */
export function ReadinessResult({ attempt, nudge }: { attempt: MockReadinessAttempt; nudge?: React.ReactNode }) {
  const percent = attempt.percent ?? 0;
  const tone = scoreTone(percent, attempt.pass_percent);
  const fullAccess = attempt.access !== null;
  const reviewed = attempt.reviewed ?? [];
  const locked = attempt.locked ?? [];
  const intro =
    tone === "good"
      ? "You're scoring above the pass mark. A full-length timed exam is the real test of stamina."
      : tone === "close"
        ? `You're close. Focus on ${attempt.weakest_domain ?? "your weakest domain"} and you could be ready soon.`
        : `There's work to do, and now you know where. Start with ${attempt.weakest_domain ?? "your weakest domain"}.`;

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-4xl flex-1 flex-col gap-8 px-4 py-8">
      <Link href={`/mock-tests/${attempt.certification_slug}`} className="w-fit text-sm text-muted hover:text-foreground">
        ← {attempt.exam_code} mock tests
      </Link>

      <section className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-surface p-5 text-center sm:flex-row sm:p-6 sm:text-left">
        <ReadinessRing percent={percent} passPercent={attempt.pass_percent} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{attempt.exam_code} readiness check</p>
          <h1 className={`text-2xl font-bold sm:text-3xl ${TONE_TEXT[tone]}`}>{attempt.label}</h1>
          <p className="text-sm text-foreground">
            {attempt.score} of {attempt.total} correct. {intro}
          </p>
          {attempt.next_available_at && (
            <p className="mt-1 inline-flex items-center justify-center gap-1.5 text-xs text-muted sm:justify-start">
              <ClockIcon className="h-3.5 w-3.5" /> You can take the check again on {indiaDate(attempt.next_available_at)}.
            </p>
          )}
        </div>
      </section>

      {attempt.domain_results && attempt.domain_results.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-foreground">Readiness by exam domain</h2>
          <DomainBars rows={attempt.domain_results} passPercent={attempt.pass_percent} />
        </section>
      )}

      {fullAccess && attempt.first_exam_id ? (
        <section className="flex flex-col gap-3 rounded-2xl border border-accent/40 bg-accent/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-foreground">Ready for the real thing?</h2>
            <p className="text-sm text-muted">
              {attempt.access === "premium"
                ? `Your Premium membership includes all ${attempt.full_exam_count} full-length ${attempt.exam_code} exams, with an AI tutor and a study plan.`
                : `You have all ${attempt.full_exam_count} full-length ${attempt.exam_code} exams.`}
            </p>
          </div>
          <StartExamButton examId={attempt.first_exam_id} resumeAttemptId={null} retake={false} />
        </section>
      ) : (
        nudge
      )}

      {reviewed.length > 0 && (
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">{reviewed.length} questions reviewed</h2>
            <p className="text-sm text-muted">The ones most worth your time: what you missed first.</p>
          </div>
          <ol className="flex flex-col gap-4">
            {reviewed.map((q) => (
              <li key={q.id}>
                <QuestionReview q={q} label={`Question ${q.number}`} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {locked.length > 0 && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-bold text-foreground">The other {locked.length} questions</h2>
            <p className="text-sm text-muted">
              {fullAccess
                ? "Answers and explanations for these come with the full exams, where every question is explained."
                : "Answers and explanations are locked. Premium explains every question in all the full exams."}
            </p>
          </div>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {locked.map((q) => (
              <li key={q.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-7 shrink-0 text-sm font-semibold text-muted">{q.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-foreground">{q.prompt.replace(/[`*#>\[\]_]/g, "").slice(0, 140)}</span>
                  {q.domain && <span className="block truncate text-xs text-muted">{q.domain}</span>}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                    q.outcome === "correct"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                      : q.outcome === "unanswered"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : "bg-red-500/15 text-red-700 dark:text-red-400"
                  }`}
                >
                  {q.outcome === "correct" ? "Correct" : q.outcome === "unanswered" ? "Skipped" : "Incorrect"}
                </span>
                <LockIcon className="h-4 w-4 shrink-0 text-muted" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-muted">
        Practice questions written from the official exam guide, not real exam content. A readiness check is a quick
        estimate; full-length exams give the truest picture.
      </p>
    </main>
  );
}
