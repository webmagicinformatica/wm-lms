import type { Metadata } from "next";
import Link from "next/link";

import { apiFetchOrNotFound } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { markdownToText } from "@/lib/mini-markdown";
import { signupHref } from "@/lib/next-path";
import { JsonLd, pageMetadata } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { indiaDate, type MockPracticePage, type MockSampleQuestion } from "@/lib/mock-tests";
import { SampleQuestion } from "@/components/mock-tests/sample-question";
import { StartReadinessButton } from "@/components/mock-tests/start-readiness-button";
import { CheckCircleIcon, ChevronRightIcon, ClockIcon, QuizIcon } from "@/components/ui/icons";

type Params = Promise<{ slug: string; domain: string }>;

function practicePath(slug: string, domain: string) {
  return `/mock-tests/${slug}/practice/${domain}`;
}

function load(slug: string, domain: string) {
  return apiFetchOrNotFound<MockPracticePage>(
    `/api/mock-tests/${encodeURIComponent(slug)}/practice/${encodeURIComponent(domain)}`,
  );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, domain } = await params;
  const page = await load(slug, domain);
  return pageMetadata({
    title: `${page.exam_code} Practice Questions: ${page.domain.name} (with Answers)`,
    description: `${page.questions.length} free ${page.exam_code} practice questions on ${page.domain.name} with answers and explanations, plus a free readiness check.`,
    path: practicePath(slug, domain),
  });
}

/** schema.org Quiz (practice problems): each question with its options as
 * suggested answers, the right one(s) as accepted answers with our explanation. */
function quizJsonLd(page: MockPracticePage, url: string) {
  const answer = (q: MockSampleQuestion, i: number) => ({
    "@type": "Answer",
    position: i,
    text: markdownToText(q.options[i] ?? ""),
    ...(q.explanation ? { answerExplanation: { "@type": "Comment", text: markdownToText(q.explanation) } } : {}),
  });
  return {
    "@context": "https://schema.org",
    "@type": "Quiz",
    name: `${page.exam_code} practice questions: ${page.domain.name}`,
    url,
    inLanguage: "en",
    isAccessibleForFree: true,
    educationalLevel: page.certification_title,
    about: { "@type": "Thing", name: page.domain.name },
    provider: { "@type": "Organization", name: "WebMagic Informatica" },
    hasPart: page.questions.map((q) => {
      const accepted = q.correct.map((i) => answer(q, i));
      return {
        "@type": "Question",
        eduQuestionType: q.type === "multiple" ? "Checkbox" : "Multiple choice",
        learningResourceType: "Practice problem",
        text: markdownToText(q.prompt),
        suggestedAnswer: q.options
          .map((o, i) => ({ "@type": "Answer", position: i, text: markdownToText(o) }))
          .filter((_a, i) => !q.correct.includes(i)),
        acceptedAnswer: accepted.length === 1 ? accepted[0] : accepted,
      };
    }),
  };
}

export default async function PracticeDomainPage({ params }: { params: Params }) {
  const { slug, domain } = await params;
  const [page, session] = await Promise.all([load(slug, domain), getOptionalSession()]);
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}${practicePath(slug, domain)}`;
  const packHref = `/mock-tests/${slug}`;
  const others = page.domains.filter((d) => d.slug !== page.domain.slug);
  const readiness = page.readiness;
  const latest = readiness?.latest ?? null;
  const ctaLink =
    "inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-base font-semibold text-accent-foreground hover:bg-accent-hover";
  // The main button: sign up, start (or resume) the check right here, or say
  // when the next one opens during the 7-day wait.
  let cta: React.ReactNode;
  if (!session) {
    cta = (
      <Link href={signupHref(practicePath(slug, domain))} className={ctaLink}>
        Sign up free to take the check
      </Link>
    );
  } else if (readiness?.can_start && (session.role === "STUDENT" || session.role === "ADMIN")) {
    cta = (
      <StartReadinessButton
        packId={page.pack_id}
        resumeAttemptId={readiness.running_attempt_id}
        label={latest ? "Retake the readiness check" : "Take the free readiness check"}
        className="w-full sm:w-64"
      />
    );
  } else if (readiness?.next_available_at) {
    cta = (
      <div className="flex flex-col gap-1 text-sm sm:items-end sm:text-right">
        <p className="text-muted">Your next check opens on {indiaDate(readiness.next_available_at)}.</p>
        {latest && latest.percent !== null && (
          <Link href={`/mock-tests/readiness/${latest.id}`} className="font-semibold text-accent hover:text-accent-hover">
            Your last score: {latest.percent}% →
          </Link>
        )}
      </div>
    );
  } else {
    cta = (
      <Link href={`${packHref}#readiness`} className={ctaLink}>
        Go to the free readiness check
      </Link>
    );
  }
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Mock tests", item: `${siteUrl}/mock-tests` },
      { "@type": "ListItem", position: 2, name: `${page.exam_code} practice test`, item: `${siteUrl}${packHref}` },
      { "@type": "ListItem", position: 3, name: page.domain.name, item: url },
    ],
  };

  return (
    <main className="flex-1 bg-background">
      <JsonLd data={quizJsonLd(page, url)} />
      <JsonLd data={breadcrumbLd} />
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
        <nav className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/mock-tests" className="hover:text-foreground">Mock tests</Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <Link href={packHref} className="hover:text-foreground">{page.exam_code}</Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 truncate text-foreground">{page.domain.name}</span>
        </nav>

        <header className="flex flex-col gap-3">
          <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
            {page.exam_code} practice questions
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {page.exam_code} practice questions: {page.domain.name}
          </h1>
          <p className="max-w-2xl text-muted">
            {page.questions.length} free questions on <span className="font-medium text-foreground">{page.domain.name}</span>
            {page.domain.weight > 0 ? `, ${page.domain.weight}% of the ${page.certification_title} exam` : ""}. Try each one,
            then open the answer and explanation. None of them are in the free readiness check, so you can still take it fresh.
          </p>
        </header>

        {page.domains.length > 1 && (
          <nav aria-label={`${page.exam_code} practice topics`} className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">Topics</span>
            <ul className="flex flex-wrap gap-2">
              {page.domains.map((d) => {
                const current = d.slug === page.domain.slug;
                return (
                  <li key={d.slug} className="min-w-0">
                    <Link
                      href={practicePath(slug, d.slug)}
                      aria-current={current ? "page" : undefined}
                      className={`inline-flex min-h-9 max-w-full items-center rounded-full border px-3 py-1.5 text-sm ${
                        current
                          ? "border-accent bg-accent/10 font-semibold text-foreground"
                          : "border-border bg-surface text-muted hover:border-accent/60 hover:text-foreground"
                      }`}
                    >
                      <span className="truncate">{d.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        <section aria-label="Questions" className="flex flex-col gap-4">
          {page.questions.map((q, i) => (
            <SampleQuestion key={q.id} q={q} number={i + 1} label="Question" showDomain={false} />
          ))}
        </section>

        {/* The next step: the free readiness check. */}
        <section className="flex flex-col gap-4 rounded-2xl border border-accent/40 bg-accent/5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 flex-col gap-2">
            <h2 className="text-lg font-bold text-foreground">How ready are you for {page.exam_code}?</h2>
            <p className="text-sm text-muted">
              Take the free readiness check: 15 questions from every exam domain in 20 minutes, with your score per domain.
            </p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <li className="flex items-center gap-1.5"><ClockIcon className="h-3.5 w-3.5 text-accent" /> 20 minutes</li>
              <li className="flex items-center gap-1.5"><QuizIcon className="h-3.5 w-3.5 text-accent" /> 15 questions</li>
              <li className="flex items-center gap-1.5"><CheckCircleIcon className="h-3.5 w-3.5 text-accent" /> Free with an account</li>
            </ul>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            {cta}
            <Link href={packHref} className="text-center text-sm font-semibold text-accent hover:text-accent-hover">
              {page.exam_count} full {page.exam_code} exams →
            </Link>
          </div>
        </section>

        {others.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-foreground">More {page.exam_code} practice by topic</h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {others.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={practicePath(slug, d.slug)}
                    className="flex h-full flex-col gap-1 rounded-2xl border border-border bg-surface p-4 hover:border-accent/60"
                  >
                    <span className="font-semibold text-foreground">{d.name}</span>
                    <span className="text-xs text-muted">
                      {d.question_count} questions with answers{d.weight > 0 ? ` · ${d.weight}% of the exam` : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={packHref} className="text-sm font-semibold text-accent hover:text-accent-hover">
              Back to the {page.exam_code} practice test →
            </Link>
          </section>
        )}

        <p className="text-xs text-muted">
          Independent practice material written from the official exam guide. Not affiliated with or endorsed by the exam
          provider.
        </p>
      </div>
    </main>
  );
}
