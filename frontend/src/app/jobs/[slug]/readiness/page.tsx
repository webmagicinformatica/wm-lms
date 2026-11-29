import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { apiFetch, ApiError } from "@/lib/api-client";
import { getSiteFeatures } from "@/lib/site-features";
import type { JobReadiness } from "@/lib/career";
import { JobAssessment } from "@/components/career/job-assessment";
import { JobCoach } from "@/components/career/job-coach";
import { AtsPanel, CoverLetterPanel, StartInterviewButton, TrackApplication } from "@/components/career/apply-kit";
import type { ApplyKit } from "@/lib/career-tools";
import { ChevronRightIcon } from "@/components/ui/icons";

export const metadata: Metadata = { title: "Job readiness", robots: { index: false, follow: false } };

const TONE = {
  ready: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  almost: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  not_yet: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400",
};
const LABEL = { ready: "Ready to apply", almost: "Almost ready", not_yet: "Not yet ready" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export default async function JobReadinessPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  if (!(await getSiteFeatures()).premium_enabled) notFound();
  const { slug } = await params;
  let r: JobReadiness;
  try {
    r = await apiFetch<JobReadiness>(`/api/jobs/${slug}/readiness`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
  const kit = r.premium ? await apiFetch<ApplyKit>(`/api/jobs/${slug}/apply-kit`).catch(() => null) : null;

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href="/jobs" className="hover:text-foreground">Jobs</Link>
          <ChevronRightIcon className="h-3.5 w-3.5" />
          <Link href={`/jobs/${slug}`} className="hover:text-foreground">{r.job_title}</Link>
          <ChevronRightIcon className="h-3.5 w-3.5" />
          <span className="text-foreground">Am I eligible?</span>
        </nav>

        <section className={`flex flex-col gap-3 rounded-2xl border p-6 sm:flex-row sm:items-center sm:justify-between ${TONE[r.verdict.label]}`}>
          <div>
            <p className="text-sm font-semibold opacity-80">{r.job_title}</p>
            <h1 className="text-3xl font-bold">{LABEL[r.verdict.label]}</h1>
            <p className="mt-1 text-sm text-foreground">{r.verdict.text}</p>
          </div>
          <div className="flex gap-6 text-center">
            <div>
              <p className="text-3xl font-bold tabular-nums text-foreground">{r.verdict.readiness}%</p>
              <p className="text-xs text-muted">Readiness</p>
            </div>
            <div>
              <p className="text-3xl font-bold tabular-nums text-foreground">{r.match_score}%</p>
              <p className="text-xs text-muted">Skill match</p>
            </div>
            <div>
              <p className="text-3xl font-bold tabular-nums text-foreground">{r.last_percent ?? "–"}{r.last_percent !== null && "%"}</p>
              <p className="text-xs text-muted">Assessment</p>
            </div>
          </div>
        </section>

        {r.premium && kit && (
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <TrackApplication jobId={kit.job_id} initial={kit.application_status} />
            <Link href={`/student/cv?job=${slug}`} className="shrink-0 text-sm font-semibold text-accent hover:text-accent-hover">
              Tailor my CV to this job →
            </Link>
          </div>
        )}

        {!r.premium ? (
          <section className="flex flex-col items-start gap-3 rounded-2xl border border-accent/40 bg-accent/5 p-5">
            <p className="font-semibold text-foreground">
              Unlock the full readiness check for this job
            </p>
            <p className="text-sm text-muted">
              Premium adds the role&apos;s skills assessment, the courses that close your gaps, likely interview questions
              with model answers, and an AI coach to practise with.
            </p>
            <Link href="/premium" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover">
              Get Premium
            </Link>
          </section>
        ) : (
          <>
            <Section title="Your skills for this role">
              <div className="flex flex-col gap-2 text-sm">
                {r.matched.length > 0 && (
                  <p className="flex flex-wrap items-center gap-1.5">
                    <span className="text-muted">You have:</span>
                    {r.matched.map((s) => (
                      <span key={s} className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">{s}</span>
                    ))}
                  </p>
                )}
                {r.missing.length > 0 ? (
                  <ul className="flex flex-col gap-1.5">
                    {r.missing.map((s) => (
                      <li key={s} className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium">{s}</span>
                        {r.gap_courses[s] ? (
                          <Link href={r.gap_courses[s].url} className="text-xs font-semibold text-accent hover:text-accent-hover">
                            Learn it: {r.gap_courses[s].title} →
                          </Link>
                        ) : (
                          <span className="text-xs text-muted">no course yet; ask the coach below how to learn it</span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-emerald-700 dark:text-emerald-400">You have every skill this job lists.</p>
                )}
              </div>
            </Section>

            {kit && (
              <Section title="CV check (ATS score)">
                <AtsPanel slug={slug} hasCv={kit.has_cv} initial={kit.ats} />
              </Section>
            )}

            <Section title="Skills assessment">
              {r.assessment_status === "ready" ? (
                <JobAssessment slug={slug} count={r.question_count} lastPercent={r.last_percent} />
              ) : (
                <p className="text-sm text-muted">
                  {r.assessment_status === "pending"
                    ? "The assessment for this job is being prepared. Check back in a minute."
                    : "An assessment isn't available for this job yet."}
                </p>
              )}
            </Section>

            {r.interview_questions.length > 0 && (
              <Section title="Interview questions to practise">
                <ul className="flex flex-col gap-2">
                  {r.interview_questions.map((q, i) => (
                    <li key={i}>
                      <details className="group rounded-xl border border-border bg-background p-3">
                        <summary className="cursor-pointer text-sm font-medium text-foreground">
                          {q.question}
                          {q.skill && <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-[11px] text-muted">{q.skill}</span>}
                        </summary>
                        <p className="mt-2 text-sm text-muted">
                          <strong className="text-foreground">A strong answer covers:</strong> {q.good_answer}
                        </p>
                      </details>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted">Tip: paste your answer to any of these into the coach below to get it scored.</p>
              </Section>
            )}

            {r.prep_tips.length > 0 && (
              <Section title="How to prepare">
                <ul className="list-disc pl-5 text-sm text-foreground">
                  {r.prep_tips.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </Section>
            )}

            <Section title="Mock interview">
              <p className="text-sm text-muted">
                Practise a real interview for this role: the AI asks one question at a time, scores each answer out of 10 and
                tells you what a strong answer covers.
              </p>
              <StartInterviewButton slug={slug} />
            </Section>

            {kit && (
              <Section title="Cover letter">
                <CoverLetterPanel slug={slug} hasCv={kit.has_cv} kit={kit} />
              </Section>
            )}

            <Section title="AI coach for this role">
              <JobCoach slug={slug} />
            </Section>
          </>
        )}
      </div>
    </main>
  );
}
