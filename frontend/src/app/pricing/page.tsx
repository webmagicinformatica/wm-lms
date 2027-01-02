import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { formatMoney } from "@/lib/format-money";
import { indiaDate } from "@/lib/mock-tests";
import { signupHref } from "@/lib/next-path";
import type { MockPack } from "@/lib/mock-tests";
import { getPremiumStatus, rupees } from "@/lib/premium-status";
import { publicFetch, visitorFetch } from "@/lib/public-fetch";
import { JsonLd, pageMetadata } from "@/lib/seo";
import { getSiteFeatures, requireStoreOpenOrMember } from "@/lib/site-features";
import { isSubscriptionActive } from "@/lib/subscription";
import type { CourseCatalogListResponse, LearningPathCatalogItem } from "@/lib/types";
import {
  BookOpenIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ShieldCheckIcon,
  SparkleIcon,
  TrophyIcon,
} from "@/components/ui/icons";

import { getMySubscriptionAction } from "./actions";

/**
 * /pricing (SR-01, BLUEPRINT v58): what we actually sell, with live prices:
 * Premium (the main offer), one course, one mock test, and what's free. The
 * old Trial / Standard plan cards are gone; a learner still on one of those
 * plans sees a note pointing to their profile.
 */

export const metadata: Metadata = pageMetadata({
  title: "Pricing: Premium, Single Courses and Mock Tests",
  description:
    "Premium unlocks every course, mock test and career tool for one monthly or yearly price. Or pay once for a single course or a single mock test. Start free with a readiness check.",
  path: "/pricing",
});

const PLAN_LABELS: Record<string, string> = { TRIAL: "Trial", STANDARD: "Standard", PREMIUM: "Premium" };

async function lowestCoursePrice(allFree: boolean): Promise<{ min: number | null; count: number }> {
  try {
    const res = await visitorFetch<CourseCatalogListResponse>("/api/catalog/courses?page_size=100");
    const sold = res.items.filter((c) => !c.coming_soon);
    if (allFree) return { min: 0, count: sold.length };
    const prices = sold.map((c) => Number(c.price)).filter((n) => Number.isFinite(n) && n > 0);
    return { min: prices.length ? Math.min(...prices) : null, count: sold.length };
  } catch {
    return { min: null, count: 0 };
  }
}

async function mockPacks(): Promise<MockPack[]> {
  try {
    return await apiFetch<MockPack[]>("/api/mock-tests");
  } catch {
    return [];
  }
}

export default async function PricingPage() {
  await requireStoreOpenOrMember();
  const features = await getSiteFeatures();
  const [session, premium, courses, packs, paths] = await Promise.all([
    getOptionalSession(),
    getPremiumStatus(),
    lowestCoursePrice(features.all_courses_free),
    mockPacks(),
    publicFetch<LearningPathCatalogItem[]>("/api/catalog/learning-paths?kind=CAREER_TRACK").catch(() => [] as LearningPathCatalogItem[]),
  ]);
  // Old Trial/Standard subscribers still exist: tell them where their plan lives.
  const legacy =
    session && (session.role === "STUDENT" || session.role === "ADMIN")
      ? await getMySubscriptionAction().catch(() => null)
      : null;
  const legacyPlan = legacy && isSubscriptionActive(legacy) && legacy.plan !== "PREMIUM" ? legacy.plan : null;
  const legacyUntil = legacy?.current_period_end ? indiaDate(legacy.current_period_end) : null;

  const premiumOn = Boolean(features.premium_enabled && premium?.enabled);
  const autopay = premium?.autopay_available !== false;
  const onSale = packs.filter((p) => p.sales_open && Number(p.price) > 0);
  const packPrice = onSale.length ? Math.min(...onSale.map((p) => Number(p.price))) : null;
  const packCurrency = onSale[0]?.currency ?? "INR";
  const yearlySaving =
    premium && Number(premium.monthly_price) > 0
      ? Math.round((1 - Number(premium.yearly_price) / (Number(premium.monthly_price) * 12)) * 100)
      : 0;
  const courseFrom =
    courses.min === null ? null : courses.min === 0 ? "Free" : `from ${formatMoney(courses.min, "INR")} · one-time`;

  const pathPrices = paths.filter((p) => p.price).map((p) => Number(p.price));
  const pathFrom = pathPrices.length ? Math.min(...pathPrices) : null;

  const faqs: { question: string; answer: string }[] = [
    ...(premiumOn && premium
      ? [
          {
            question: "Is Premium monthly or a one-time payment?",
            answer: autopay
              ? `Premium is ${rupees(premium.monthly_price)} a month on auto-pay (UPI or card) and you can cancel any time; you keep Premium until the end of the month you paid for. Or pay ${rupees(premium.yearly_price)} once for a full year.`
              : `Premium is ${rupees(premium.monthly_price)} for 30 days or ${rupees(premium.yearly_price)} for a year, paid once. Nothing renews on its own.`,
          },
        ]
      : []),
    {
      question: "What do I get if I buy a single course?",
      answer: features.all_courses_free
        ? "Courses are free right now: enrol in any course and keep every lesson, lab and quiz, with a certificate when you finish."
        : "That course for good: every lesson, lab and quiz, and a certificate when you finish. You pay once; there's nothing to renew.",
    },
    ...(pathFrom !== null
      ? [
          {
            question: "Can I buy a whole career path?",
            answer: `Yes, where its page shows a price for the whole path: from ${formatMoney(pathFrom, "INR")}, paid once. Its courses are yours for good, courses marked Coming soon are included when they open, and what you already paid for courses on that path comes off the price.`,
          },
        ]
      : []),
    ...(packPrice !== null
      ? [
          {
            question: "What do I get if I buy a single mock test?",
            answer: `All the full-length, timed exams for that certification with every answer explained, yours for good, for ${formatMoney(packPrice, packCurrency)} once.${premiumOn ? " The AI tutor and study plan come with Premium." : ""}`,
          },
        ]
      : []),
    {
      question: "Can I try before I pay?",
      answer:
        "Yes. Every mock test has a free 15-question readiness check and free sample questions, and courses have free preview lessons. You only need a free account.",
    },
  ];
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };

  return (
    <main className="flex-1 bg-background">
      <JsonLd data={faqLd} />
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-3 px-6 py-12 text-center sm:py-14">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Simple pricing</h1>
          <p className="max-w-xl text-muted">
            {premiumOn
              ? "One plan for everything, or pay once for just the course or mock test you need. Start free."
              : "Pay once for the course or mock test you need. Start free."}
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10 sm:px-6 sm:py-12">
        {legacyPlan && (
          <p className="rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-center text-sm text-foreground">
            You&apos;re on our earlier {PLAN_LABELS[legacyPlan] ?? legacyPlan} plan
            {legacyUntil ? ` until ${legacyUntil}` : ""}; it keeps working as before. Questions about it?{" "}
            <Link href="/contact" className="font-semibold text-accent hover:underline">
              Contact us
            </Link>
            .
          </p>
        )}

        {premiumOn && premium && (
          <section
            aria-labelledby="premium-heading"
            className="relative grid gap-6 overflow-hidden rounded-3xl border border-accent/50 bg-surface p-6 shadow-lg sm:p-8 lg:grid-cols-[1.3fr_1fr] lg:items-center"
          >
            <div className="flex min-w-0 flex-col gap-4">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
                <SparkleIcon className="h-3.5 w-3.5" /> Premium · best value
              </span>
              <h2 id="premium-heading" className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Everything, in one plan
              </h2>
              <ul className="grid gap-2.5 text-sm text-foreground sm:grid-cols-2">
                {[
                  premium.course_count && premium.course_count > 1
                    ? `All ${premium.course_count} courses, labs and certificates`
                    : "Every course, lab and certificate",
                  "Every certification mock test",
                  "AI tutor and a study plan after each exam",
                  "AI course assistant",
                  "Jobs matched to your skills",
                  "CV builder, ATS check and AI mock interviews",
                ].map((perk) => (
                  <li key={perk} className="flex items-start gap-2">
                    <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background/60 p-5">
              <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
                <div className="rounded-xl border border-border p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">{autopay ? "Monthly" : "30 days"}</p>
                  <p className="mt-1 flex flex-wrap items-baseline text-xl font-bold text-foreground sm:text-2xl">
                    {rupees(premium.monthly_price)}
                    <span className="text-sm font-medium text-muted">{autopay ? "/month" : ""}</span>
                  </p>
                </div>
                <div className="relative rounded-xl border border-accent/60 bg-accent/5 p-3">
                  {yearlySaving > 0 && (
                    <span className="absolute -top-2.5 right-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">
                      Save {yearlySaving}%
                    </span>
                  )}
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">1 year</p>
                  <p className="mt-1 text-xl font-bold text-foreground sm:text-2xl">{rupees(premium.yearly_price)}</p>
                </div>
              </div>
              <p className="text-center text-xs text-muted">
                {autopay ? "Monthly auto-pay, cancel anytime · the year is paid once" : "Paid once, nothing renews on its own"}
              </p>
              {premium.active ? (
                <Link
                  href="/student/profile"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border px-5 font-semibold text-foreground hover:border-accent/50"
                >
                  You have Premium · manage it
                </Link>
              ) : (
                <Link
                  href="/premium?from=pricing"
                  className="inline-flex min-h-12 items-center justify-center gap-1 rounded-xl bg-accent px-5 font-semibold text-accent-foreground hover:bg-accent-hover"
                >
                  Get Premium <ChevronRightIcon className="h-4 w-4" />
                </Link>
              )}
            </div>
          </section>
        )}

        <section aria-labelledby="once-heading" className="flex flex-col gap-5">
          <div className="flex items-center gap-4 text-sm font-medium text-muted">
            <div className="h-px flex-1 bg-border" />
            <h2 id="once-heading">{premiumOn ? "Or pay once" : "Pay once"}</h2>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            <OnceCard
              icon={<BookOpenIcon className="h-5 w-5" />}
              title="One course"
              price={courseFrom}
              perks={["Every lesson, lab and quiz", "Yours for good", "Certificate when you finish"]}
              href="/courses"
              cta="Browse courses"
            />
            {packPrice !== null && (
              <OnceCard
                icon={<TrophyIcon className="h-5 w-5" />}
                title="One mock test"
                price={`${formatMoney(packPrice, packCurrency)} · one-time`}
                perks={["Every full, timed exam for one certification", "Every answer explained", "Yours for good"]}
                href="/mock-tests"
                cta="Find your exam"
              />
            )}
            <OnceCard
              icon={<SparkleIcon className="h-5 w-5" />}
              title="Start free"
              price="₹0"
              perks={["15-question readiness check for every exam", "Free sample questions", "Free preview lessons"]}
              href={session ? "/mock-tests" : signupHref("/mock-tests")}
              cta={session ? "Take a readiness check" : "Create a free account"}
              free
            />
          </div>
        </section>

        <section aria-labelledby="faq-heading" className="flex flex-col gap-4">
          <h2 id="faq-heading" className="text-xl font-semibold text-foreground">
            Questions
          </h2>
          <div className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-surface">
            {faqs.map((f) => (
              <details key={f.question} className="group px-5 py-4">
                <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 font-medium text-foreground [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-2 text-sm text-muted">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <p className="flex items-start justify-center gap-2 text-center text-sm text-muted">
          <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <span>
            Secure payments by Razorpay (UPI, cards, netbanking). See our{" "}
            <Link href="/refund-policy" className="font-medium text-foreground underline underline-offset-2">
              refund policy
            </Link>
            .
          </span>
        </p>
      </div>
    </main>
  );
}

function OnceCard({
  icon,
  title,
  price,
  perks,
  href,
  cta,
  free = false,
}: {
  icon: React.ReactNode;
  title: string;
  price: string | null;
  perks: string[];
  href: string;
  cta: string;
  free?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            free ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400" : "bg-accent/12 text-accent"
          }`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground">{title}</h3>
          {price && <p className="text-sm text-muted">{price}</p>}
        </div>
      </div>
      <ul className="flex flex-1 flex-col gap-2 text-sm text-muted">
        {perks.map((p) => (
          <li key={p} className="flex items-start gap-2">
            <CheckCircleIcon className={`mt-0.5 h-4 w-4 shrink-0 ${free ? "text-emerald-500" : "text-accent"}`} />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <Link
        href={href}
        className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:border-accent/50 hover:bg-accent/5"
      >
        {cta} <ChevronRightIcon className="h-4 w-4" />
      </Link>
    </div>
  );
}
