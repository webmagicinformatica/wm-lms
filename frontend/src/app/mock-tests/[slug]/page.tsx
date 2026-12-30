import type { Metadata } from "next";
import { requireStoreOpenOrMember } from "@/lib/site-features";
import Link from "next/link";

import { apiFetchOrNotFound } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { formatMoney } from "@/lib/format-money";
import { loginHref, signupHref } from "@/lib/next-path";
import { JsonLd, pageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { getPremiumStatus, premiumPrice } from "@/lib/premium-status";
import { indiaDate, scoreTone, TONE_TEXT, type MockPack } from "@/lib/mock-tests";
import { BuyPackButton } from "@/components/mock-tests/buy-pack-button";
import { RedeemCreditButton } from "@/components/mock-tests/redeem-credit-button";
import { SampleQuestion } from "@/components/mock-tests/sample-question";
import { StartExamButton } from "@/components/mock-tests/start-exam-button";
import { StartReadinessButton } from "@/components/mock-tests/start-readiness-button";
import {
  CheckCircleIcon,
  ChevronRightIcon,
  ClockIcon,
  LockIcon,
  QuizIcon,
  SparkleIcon,
  TrophyIcon,
} from "@/components/ui/icons";

function totals(pack: MockPack) {
  const questions = pack.exams.reduce((n, e) => n + e.question_count, 0);
  return { questions, perExam: pack.exams[0]?.question_count ?? 0 };
}

/** The year searchers put in "<exam> practice test 2027": from December on, next year's (SEO-27). */
function examYear(now = new Date()): number {
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  return ist.getUTCFullYear() + (ist.getUTCMonth() === 11 ? 1 : 0);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const pack = await apiFetchOrNotFound<MockPack>(`/api/mock-tests/${slug}`);
  // P6-05: the landing page targets "<exam code> practice test"; SEO-27 adds the
  // year and the number of free questions on the page.
  const free = pack.samples.length;
  // Long exam names drop the count, so the whole title fits in Google's ~60 characters with the site suffix.
  const base = `${pack.exam_code} Practice Test ${examYear()}`;
  return pageMetadata({
    title: free > 0 && base.length <= 37 ? `${base}: ${free} Free Questions` : base,
    description:
      free > 0
        ? `Free ${pack.exam_code} practice test: ${free} questions with answers and explanations, no login. Plus a 15-question readiness check and ${pack.exams.length} timed mock exams.`
        : `Free ${pack.exam_code} practice test: a 15-question readiness check and ${pack.exams.length} timed mock exams with answers explained.`,
    path: `/mock-tests/${slug}`,
  });
}

/** Questions everyone asks; the certification's own FAQ (admin) comes first. */
function defaultFaqs(pack: MockPack, perExam: number): { question: string; answer: string }[] {
  const premium = pack.premium_enabled;
  return [
    {
      question: `Is the ${pack.exam_code} readiness check really free?`,
      answer: `Yes. Sign up free and take a 15-question, 20-minute check drawn from every exam domain. You get your readiness score, a score per domain and three questions explained. You can retake it every 7 days.`,
    },
    premium
      ? {
          question: "What do I get with Premium?",
          answer: `All ${pack.exams.length} full-length ${pack.exam_code} exams (${perExam} questions, ${pack.duration_minutes} minutes each) with every answer explained, an AI tutor that explains your mistakes, and a study plan after every exam. Premium also includes every other certification mock test and our career tools.`,
        }
      : {
          question: "What do I get with the full mock tests?",
          answer: `All ${pack.exams.length} full-length ${pack.exam_code} exams (${perExam} questions, ${pack.duration_minutes} minutes each), every answer explained with documentation links, results by domain and unlimited retakes.`,
        },
    ...(premium && pack.sales_open
      ? [
          {
            question: `Can I buy just the ${pack.exam_code} mock tests?`,
            answer: `Yes. Buy just this mock test for ${formatMoney(pack.price, pack.currency)}, one-time: all ${pack.exams.length} full exams with every answer explained, yours for good. The AI tutor and study plan come with Premium.`,
          },
        ]
      : []),
    {
      question: "Are these real exam questions?",
      answer:
        "No. They are original practice questions written from the official exam guide and its domain weights. They are never copied from the real exam.",
    },
    {
      question: "How is my score worked out?",
      answer: `A question counts only if you pick exactly the right options. Your percentage is compared with a ${pack.pass_percent}% pass mark, and each domain is scored separately so you know what to study next.`,
    },
  ];
}

export default async function MockPackPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStoreOpenOrMember(); // P6-26
  const { slug } = await params;
  const [pack, session, premium] = await Promise.all([
    apiFetchOrNotFound<MockPack>(`/api/mock-tests/${slug}`),
    getOptionalSession(),
    getPremiumStatus(),
  ]);
  const { questions, perExam } = totals(pack);
  const learner = !session || session.role === "STUDENT" || session.role === "ADMIN";
  const hasAccess = pack.access !== null;
  const readiness = pack.readiness;
  const latest = readiness?.latest ?? null;
  const premiumHref = `/premium?from=${encodeURIComponent(`mock-${slug}`)}`;
  const faqs = [...pack.faqs, ...defaultFaqs(pack, perExam)];
  const siteUrl = getSiteUrl();

  // The AI tutor and study plan are Premium-only: list them for members (and
  // admins) who get them, and for visitors being sold Premium, but not for
  // past buyers, who keep the exams without them.
  const getsPremiumExtras =
    pack.premium_enabled && (pack.access === null || pack.access === "premium" || pack.access === "admin");
  const included = [
    `${pack.exams.length} full-length exams, ${perExam} questions each`,
    `${pack.duration_minutes} minutes per exam, timed like the real thing`,
    "Every answer explained, with official documentation links",
    ...(getsPremiumExtras ? ["AI tutor on every question you get wrong", "A study plan after every exam"] : []),
    `Score by domain against the ${pack.pass_percent}% pass mark`,
  ];
  const extrasNote =
    pack.premium_enabled && pack.access === "purchased" ? "The AI tutor and study plan come with Premium." : null;

  /* ---------- the action panel ---------- */
  const readinessBlock = learner && (
    <div id="readiness" className="flex scroll-mt-24 flex-col gap-2 rounded-xl border border-border bg-background p-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <ClockIcon className="h-4 w-4 text-accent" /> Free readiness check
      </p>
      {latest && latest.percent !== null ? (
        <Link href={`/mock-tests/readiness/${latest.id}`} className="flex items-center justify-between gap-2 text-sm hover:text-accent">
          <span className="text-muted">Your last score</span>
          <span className={`font-semibold ${TONE_TEXT[scoreTone(latest.percent, pack.pass_percent)]}`}>
            {latest.percent}% · {latest.label} →
          </span>
        </Link>
      ) : (
        <p className="text-xs text-muted">15 questions across every domain, 20 minutes. See where you stand before you book.</p>
      )}
      {!session ? (
        <>
          <Link
            href={signupHref(`/mock-tests/${slug}`)}
            className={`inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold ${
              hasAccess ? "border border-accent/50 bg-accent/10 text-foreground" : "bg-accent text-accent-foreground hover:bg-accent-hover"
            }`}
          >
            Sign up free to take the check
          </Link>
          <p className="text-center text-xs text-muted">
            Have an account?{" "}
            <Link href={loginHref(`/mock-tests/${slug}`)} className="font-semibold text-accent hover:text-accent-hover">
              Log in
            </Link>
          </p>
        </>
      ) : readiness && readiness.can_start ? (
        <StartReadinessButton
          packId={pack.id}
          resumeAttemptId={readiness.running_attempt_id}
          label={latest ? "Retake the readiness check" : "Take the free readiness check"}
          variant={hasAccess || latest ? "secondary" : "primary"}
        />
      ) : readiness?.next_available_at ? (
        <p className="text-xs text-muted">You can take it again on {indiaDate(readiness.next_available_at)}.</p>
      ) : null}
    </div>
  );

  let accessPanel: React.ReactNode;
  if (hasAccess) {
    accessPanel = (
      <div className="flex items-start gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
        <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
        <span>
          {pack.access === "premium"
            ? "Included in your Premium membership"
            : pack.access === "purchased"
              ? "You have these mock tests for good"
              : "Admin access to every exam"}
          <span className="block text-xs font-normal text-foreground/80">Start any exam below. Retakes are unlimited.</span>
        </span>
      </div>
    );
  } else if (pack.premium_enabled) {
    accessPanel = (
      <div className="flex flex-col gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
            <SparkleIcon className="h-4 w-4" /> Included in Premium
          </p>
          <p className="mt-1 text-lg font-bold leading-snug text-foreground">
            All {pack.exams.length} full exams, an AI tutor and a study plan
          </p>
          <p className="text-xs text-muted">Plus every other certification mock test and the career tools.</p>
        </div>
        {session && pack.referral_credits > 0 && <RedeemCreditButton packId={pack.id} credits={pack.referral_credits} />}
        {learner && (
          <Link
            href={premiumHref}
            className={`inline-flex min-h-12 items-center justify-center rounded-xl px-5 text-base font-semibold ${
              latest ? "bg-accent text-accent-foreground hover:bg-accent-hover" : "border border-accent bg-surface text-accent hover:bg-accent/10"
            }`}
          >
            Get Premium{premium?.monthly_price ? ` · ${premiumPrice(premium)}` : ""}
          </Link>
        )}
        {learner && pack.sales_open && (
          // MT-02: one pack on its own, under Premium (the same card: one upgrade prompt per page).
          <div data-buy-alone="" className="flex flex-col gap-2 border-t border-border pt-3">
            <p className="text-sm font-semibold text-foreground">Only need {pack.exam_code}?</p>
            {session ? (
              <BuyPackButton
                packId={pack.id}
                variant="secondary"
                label={`Buy just this mock test · ${formatMoney(pack.price, pack.currency)}`}
                description={`${pack.exam_code} mock tests`}
              />
            ) : (
              <Link
                href={loginHref(`/mock-tests/${slug}#buy`)}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-5 text-[15px] font-semibold text-foreground hover:border-accent/50 hover:bg-accent/5"
              >
                Buy just this mock test · {formatMoney(pack.price, pack.currency)}
              </Link>
            )}
            <p className="text-xs text-muted">
              One-time payment, yours for good: all {pack.exams.length} exams with every answer explained. The AI tutor
              and study plan come with Premium.
            </p>
          </div>
        )}
      </div>
    );
  } else {
    // Premium switched off for the site: the original one-time purchase.
    accessPanel = (
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">One-time payment</p>
          <p className="text-3xl font-bold text-foreground">{formatMoney(pack.price, pack.currency)}</p>
          <p className="text-xs text-muted">All {pack.exams.length} exams · lifetime access</p>
        </div>
        {session && pack.referral_credits > 0 && <RedeemCreditButton packId={pack.id} credits={pack.referral_credits} />}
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
      </div>
    );
  }

  const panel = (
    <>
      {accessPanel}
      {readinessBlock}
      <ul className="flex flex-col gap-2 text-sm">
        {included.map((b) => (
          <li key={b} className="flex items-start gap-2 text-foreground">
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            {b}
          </li>
        ))}
      </ul>
      {extrasNote && (
        <p className="text-xs text-muted">
          {extrasNote}{" "}
          <Link href={premiumHref} className="font-semibold text-accent hover:text-accent-hover">
            See Premium
          </Link>
        </p>
      )}
    </>
  );

  const courseLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: `${pack.exam_code} practice test: ${pack.certification_title}`,
    description: `${pack.exams.length} full-length timed practice exams (${questions} questions) and a free 15-question readiness check for ${pack.certification_title}, covering every exam domain with explanations.`,
    provider: { "@type": "Organization", name: "WebMagic Informatica", sameAs: siteUrl },
    url: `${siteUrl}/mock-tests/${slug}`,
    // The exam this practice course prepares for; it does not award the vendor certification.
    about: { "@type": "Thing", name: pack.certification_title },
    teaches: pack.domains.map((d) => d.name),
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };

  return (
    <main className="flex-1 bg-background">
      <JsonLd data={courseLd} />
      <JsonLd data={faqLd} />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
        <nav className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/mock-tests" className="hover:text-foreground">Mock tests</Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 truncate text-foreground">{pack.exam_code}</span>
        </nav>

        <div className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-8">
            <header className="flex flex-col gap-3">
              <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
                Free readiness check · {pack.exams.length} mock exams
              </span>
              <div className="flex flex-col gap-1">
                <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  {pack.exam_code} practice test
                </h1>
                <p className="text-lg font-semibold text-muted sm:text-xl">{pack.certification_title}</p>
              </div>
              <p className="max-w-2xl text-muted">
                Find out if you&apos;re ready before you pay for the real exam. Start with a free 15-question readiness
                check, then practise with {pack.exams.length} full-length timed exams, every answer explained.
              </p>
              <ul className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { icon: <QuizIcon className="h-4 w-4" />, value: String(pack.exams.length), label: "full exams" },
                  { icon: <CheckCircleIcon className="h-4 w-4" />, value: String(questions), label: "questions" },
                  { icon: <ClockIcon className="h-4 w-4" />, value: `${pack.duration_minutes} min`, label: "per exam" },
                  { icon: <TrophyIcon className="h-4 w-4" />, value: `${pack.pass_percent}%`, label: "pass mark" },
                ].map((s) => (
                  <li key={s.label} className="flex items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2.5">
                    <span className="text-accent">{s.icon}</span>
                    <span className="min-w-0">
                      <span className="block text-base font-bold leading-tight text-foreground">{s.value}</span>
                      <span className="block text-xs text-muted">{s.label}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </header>

            {/* Phones: the action panel right under the title (the sidebar is desktop only). */}
            {/* #buy: the course card's "buy just this mock test" link lands here on phones; on wide screens the
                same panel is the sticky sidebar, already in view. */}
            <div id="buy" className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-border bg-surface p-4 lg:hidden">{panel}</div>

            {/* How it works: learn, get certified, get hired. */}
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold text-foreground">How it works</h2>
              <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { step: "1", title: "Free readiness check", text: "15 questions from every domain in 20 minutes. Free with an account." },
                  {
                    step: "2",
                    title: "Full timed exams",
                    text: `${pack.exams.length} × ${perExam} questions in ${pack.duration_minutes} minutes${pack.premium_enabled ? ", included in Premium" : ""}.`,
                  },
                  {
                    step: "3",
                    title: pack.premium_enabled ? "Fix your weak spots" : "Review every answer",
                    text: pack.premium_enabled
                      ? "An AI tutor explains each mistake and a study plan links the lessons to study."
                      : "Every answer explained, with links to the official documentation.",
                  },
                ].map((s) => (
                  <li key={s.step} className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
                      {s.step}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-foreground">{s.title}</span>
                      <span className="block text-sm text-muted">{s.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            {pack.domains.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="text-lg font-bold text-foreground">What the exam covers</h2>
                <ul className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
                  {pack.domains.map((d) => (
                    <li key={d.name} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="min-w-0 font-medium text-foreground">{d.name}</span>
                        <span className="shrink-0 tabular-nums text-muted">{d.weight}% of the exam</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-background">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${d.weight}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted">Every exam and the readiness check follow these weights.</p>
              </section>
            )}

            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold text-foreground">Full exams</h2>
              <ul className="flex flex-col gap-3">
                {pack.exams.map((exam) => (
                  <li key={exam.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">{exam.title}</p>
                      <p className="text-sm text-muted">
                        {exam.question_count} questions · {pack.duration_minutes} min
                        {exam.best_percent !== null && (
                          <>
                            {" "}· best{" "}
                            <span className={`font-semibold ${TONE_TEXT[scoreTone(exam.best_percent, pack.pass_percent)]}`}>
                              {exam.best_percent}%
                            </span>{" "}
                            ({exam.attempts} attempt{exam.attempts === 1 ? "" : "s"})
                          </>
                        )}
                      </p>
                    </div>
                    {hasAccess ? (
                      <StartExamButton examId={exam.id} resumeAttemptId={exam.in_progress_attempt_id} retake={exam.attempts > 0} />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-background px-3 py-1 text-xs font-semibold text-muted">
                        <LockIcon className="h-3.5 w-3.5" /> {pack.premium_enabled ? "Included in Premium" : "Locked"}
                      </span>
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
                          <span className="text-muted">{indiaDate(a.submitted_at!)}</span>
                          <span className={`w-12 text-right font-semibold ${a.passed ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                            {a.percent}%
                          </span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </section>
            )}

            {pack.samples.length > 0 && (
              <section className="flex flex-col gap-3">
                <div>
                  <h2 className="text-lg font-bold text-foreground">{pack.samples.length} free {pack.exam_code} practice questions</h2>
                  <p className="text-sm text-muted">
                    With answers and explanations, no sign-up needed. The same style and difficulty as the full exams: try each one, then
                    check the answer.
                  </p>
                </div>
                <div className="flex flex-col gap-4">
                  {pack.samples.map((q, i) => (
                    <SampleQuestion key={q.id} q={q} number={i + 1} label="Question" />
                  ))}
                </div>
              </section>
            )}

            {pack.practice_domains.length > 0 && (
              <section className="flex flex-col gap-3" aria-labelledby="practice-by-topic">
                <div>
                  <h2 id="practice-by-topic" className="text-lg font-bold text-foreground">Practice questions by topic</h2>
                  <p className="text-sm text-muted">
                    Free {pack.exam_code} questions for each exam domain, with answers and explanations.
                  </p>
                </div>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {pack.practice_domains.map((d) => (
                    <li key={d.slug}>
                      <Link
                        href={`/mock-tests/${slug}/practice/${d.slug}`}
                        className="group flex h-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 hover:border-accent/60"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                          <QuizIcon className="h-4 w-4" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="font-semibold text-foreground group-hover:text-accent">{d.name}</span>
                          <span className="text-xs text-muted">
                            {d.question_count} questions{d.weight > 0 ? ` · ${d.weight}% of the exam` : ""}
                          </span>
                        </span>
                        <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted group-hover:text-accent" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(pack.certification_description || Object.keys(pack.exam_facts).length > 0) && (
              <section className="flex flex-col gap-3">
                <h2 className="text-lg font-bold text-foreground">About the {pack.exam_code} exam</h2>
                <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
                  {pack.certification_description && <p className="text-sm text-foreground">{pack.certification_description}</p>}
                  {Object.keys(pack.exam_facts).length > 0 && (
                    <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                      {(
                        [
                          ["duration", "Exam length"],
                          ["questions", "Questions"],
                          ["fee", "Exam fee"],
                          ["delivery", "Where you take it"],
                        ] as const
                      )
                        .filter(([k]) => pack.exam_facts[k])
                        .map(([k, label]) => (
                          <div key={k} className="rounded-lg bg-background px-3 py-2">
                            <dt className="text-xs text-muted">{label}</dt>
                            <dd className="font-medium text-foreground">{pack.exam_facts[k]}</dd>
                          </div>
                        ))}
                    </dl>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <Link href={`/certifications/${pack.certification_slug}`} className="font-semibold text-accent hover:text-accent-hover">
                      Prep plan for this certification →
                    </Link>
                    {pack.exam_facts.official_url && (
                      <a href={pack.exam_facts.official_url} target="_blank" rel="noopener noreferrer" className="text-muted underline hover:text-foreground">
                        Official exam page ↗
                      </a>
                    )}
                  </div>
                </div>
              </section>
            )}

            {pack.related_courses.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="text-lg font-bold text-foreground">Courses that prepare you</h2>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {pack.related_courses.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/courses/${c.slug}`} className="flex h-full flex-col gap-1 rounded-2xl border border-border bg-surface p-4 hover:border-accent/60">
                        {c.stage && <span className="text-xs font-semibold uppercase tracking-wide text-accent">{c.stage}</span>}
                        <span className="font-semibold text-foreground">{c.title}</span>
                        <span className="text-xs text-muted">View course →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-bold text-foreground">Questions</h2>
              <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                {faqs.map((f) => (
                  <details key={f.question} className="group">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                      <span>{f.question}</span>
                      <span aria-hidden className="shrink-0 text-muted transition-transform group-open:rotate-180">⌄</span>
                    </summary>
                    <p className="px-4 pb-4 text-sm text-muted">{f.answer}</p>
                  </details>
                ))}
              </div>
            </section>

            <p className="text-xs text-muted">
              Independent practice material written from the official exam guide. Not affiliated with or endorsed by the
              exam provider.
            </p>
          </div>

          <aside className="hidden h-fit min-w-0 flex-col gap-4 rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-20 lg:flex">
            {panel}
          </aside>
        </div>
      </div>
    </main>
  );
}
