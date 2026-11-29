import type { Metadata } from "next";
import Link from "next/link";

import { apiFetchOrNotFound } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { formatMoney } from "@/lib/format-money";
import { loginHref } from "@/lib/next-path";
import { pageMetadata } from "@/lib/seo";
import { getSiteFeatures } from "@/lib/site-features";
import type { MockPack } from "@/lib/mock-tests";
import { BuyPackButton } from "@/components/mock-tests/buy-pack-button";
import { StartExamButton } from "@/components/mock-tests/start-exam-button";
import { RedeemCreditButton } from "@/components/mock-tests/redeem-credit-button";
import { CheckCircleIcon, ChevronRightIcon } from "@/components/ui/icons";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pack = await apiFetchOrNotFound<MockPack>(`/api/mock-tests/${slug}`);
  const questions = pack.exams.reduce((n, e) => n + e.question_count, 0);
  return pageMetadata({
    title: `${pack.exam_code} Mock Tests: ${pack.exams.length} full-length timed exams`,
    description: `${pack.exams.length} full-length ${pack.exam_code} practice exams (${questions} questions) for ${pack.certification_title}: timed like the real exam, with explanations, documentation links and results by domain.`,
    path: `/mock-tests/${slug}`,
  });
}

export default async function MockPackPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [pack, session, features] = await Promise.all([
    apiFetchOrNotFound<MockPack>(`/api/mock-tests/${slug}`),
    getOptionalSession(),
    getSiteFeatures(),
  ]);
  const questions = pack.exams.reduce((n, e) => n + e.question_count, 0);
  const price = formatMoney(pack.price, pack.currency);
  const perExam = pack.exams[0]?.question_count ?? 0;

  const benefits = [
    `${pack.exams.length} full-length exams, ${perExam} questions each`,
    `${pack.duration_minutes} minutes per exam, timed like the real thing`,
    "Single and multiple-response (\"choose two\") questions",
    "Flag questions and review everything before you submit",
    "Detailed explanations with official documentation links",
    `Score by domain, with a ${pack.pass_percent}% pass mark`,
    "Unlimited retakes, lifetime access",
  ];

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
        <nav className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href="/certifications" className="hover:text-foreground">Certifications</Link>
          <ChevronRightIcon className="h-3.5 w-3.5" />
          <Link href={`/certifications/${pack.certification_slug}`} className="hover:text-foreground">
            {pack.certification_title}
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5" />
          <span className="text-foreground">Mock tests</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
                {pack.exam_code} practice exams
              </span>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {pack.certification_title}: Mock Tests
              </h1>
              <p className="max-w-2xl text-muted">
                Find out if you&apos;re ready before you pay for the real exam. {questions} exam-style questions across{" "}
                {pack.exams.length} timed exams, each answer explained and linked to the official docs.
              </p>
            </div>

            {pack.domains.length > 0 && (
              <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="mb-3 text-sm font-semibold text-foreground">Covers every exam domain</h2>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {pack.domains.map((d) => (
                    <li key={d.name} className="flex items-center justify-between gap-3 rounded-lg bg-background px-3 py-2 text-sm">
                      <span className="text-foreground">{d.name}</span>
                      <span className="shrink-0 text-muted">{d.weight}%</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold text-foreground">Exams</h2>
              <ul className="flex flex-col gap-3">
                {pack.exams.map((exam) => (
                  <li key={exam.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-surface p-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">{exam.title}</p>
                      <p className="text-sm text-muted">
                        {exam.question_count} questions · {pack.duration_minutes} min
                        {exam.best_percent !== null && (
                          <>
                            {" "}· best{" "}
                            <span className={exam.best_percent >= pack.pass_percent ? "font-semibold text-emerald-600 dark:text-emerald-400" : "font-semibold text-red-600"}>
                              {exam.best_percent}%
                            </span>{" "}
                            ({exam.attempts} attempt{exam.attempts === 1 ? "" : "s"})
                          </>
                        )}
                      </p>
                    </div>
                    {pack.owned ? (
                      <StartExamButton examId={exam.id} resumeAttemptId={exam.in_progress_attempt_id} retake={exam.attempts > 0} />
                    ) : (
                      <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-muted">Locked</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            {pack.recent_attempts.some((a) => a.submitted_at) && (
              <section className="flex flex-col gap-3">
                <h2 className="text-lg font-bold text-foreground">Your recent results</h2>
                <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                  {pack.recent_attempts
                    .filter((a) => a.submitted_at)
                    .map((a) => (
                      <li key={a.id}>
                        <Link href={`/mock-tests/result/${a.id}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-background">
                          <span className="min-w-0 flex-1 truncate text-foreground">{a.exam_title}</span>
                          <span className="text-muted">{new Date(a.submitted_at!).toLocaleDateString()}</span>
                          <span className={`w-14 text-right font-semibold ${a.passed ? "text-emerald-600 dark:text-emerald-400" : "text-red-600"}`}>
                            {a.percent}%
                          </span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="flex h-fit flex-col gap-4 rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-20">
            {pack.owned ? (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircleIcon className="h-5 w-5" /> You have these mock tests
              </div>
            ) : (
              <>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">One-time payment</p>
                  <p className="text-3xl font-bold text-foreground">{price}</p>
                  <p className="text-xs text-muted">All {pack.exams.length} exams · lifetime access</p>
                </div>
                {features.premium_enabled && (
                  <Link
                    href="/premium"
                    className="rounded-xl border border-accent/40 bg-accent/5 p-3 text-sm text-foreground hover:bg-accent/10"
                  >
                    <strong>Included in Premium</strong>, along with every other mock test, the AI course assistant and
                    career tools. <span className="font-semibold text-accent">See Premium →</span>
                  </Link>
                )}
                {session && pack.referral_credits > 0 && (
                  <RedeemCreditButton packId={pack.id} credits={pack.referral_credits} />
                )}
                {session ? (
                  <BuyPackButton packId={pack.id} label={`Unlock ${pack.exams.length} mock exams`} description={`${pack.exam_code} mock tests`} />
                ) : (
                  <Link
                    href={loginHref(`/mock-tests/${slug}`)}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-base font-semibold text-accent-foreground hover:bg-accent-hover"
                  >
                    Log in to unlock
                  </Link>
                )}
              </>
            )}
            <ul className="flex flex-col gap-2 text-sm">
              {benefits.map((b) => (
                <li key={b} className="flex items-start gap-2 text-foreground">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {b}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">
              Independent practice material. Not affiliated with or endorsed by the exam provider.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
