import Link from "next/link";

import {
  BriefcaseIcon,
  ChatIcon,
  CheckCircleIcon,
  NewspaperIcon,
  QuizIcon,
  SparkleIcon,
} from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";
import type { PremiumStatus } from "@/lib/premium-status";

/**
 * P2-21: the homepage sells Premium.
 *
 * - Visitors and free learners get the full section: payoff headline, six
 *   benefit tiles (each with a small product visual drawn in markup, so it
 *   follows the theme and needs no images), the two prices and one
 *   "Get Premium" button. This is the page's only upgrade prompt.
 * - Premium members get a compact "Your Premium tools" strip instead.
 * - The caller hides it for admins and when Premium is switched off.
 *
 * The visuals are illustrations of the real screens, not live data, and are
 * hidden from screen readers (each tile's heading and text carry the meaning).
 * They only show what the product really does (interview answers scored out
 * of 10, the overall out of 100; mock-test packs that actually exist).
 */

const CARD_VISUAL = "rounded-xl border border-border bg-background/80 p-3 shadow-sm";

/* ---------- Product visuals ---------- */

function MatchRing({ value }: { value: number }) {
  return (
    <span
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
      style={{ background: `conic-gradient(var(--accent) ${value * 3.6}deg, var(--border-color) 0deg)` }}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-[11px] font-bold tabular-nums text-foreground">
        {value}%
      </span>
    </span>
  );
}

function JobsVisual() {
  const jobs = [
    { title: "DevOps Engineer", meta: "Bengaluru", score: 92, skills: ["Docker", "Kubernetes"] },
    { title: "Cloud Engineer", meta: "Remote", score: 78, skills: ["AWS", "Terraform"] },
  ];
  return (
    <div className="flex flex-col gap-2">
      {jobs.map((j, i) => (
        <div key={j.title} className={`${CARD_VISUAL} flex items-center gap-3 ${i === 1 ? "opacity-70" : ""}`}>
          <MatchRing value={j.score} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-foreground">{j.title}</p>
            <p className="truncate text-[11px] text-muted">{j.meta}</p>
            <div className="mt-1 flex gap-1">
              {j.skills.map((s) => (
                <span
                  key={s}
                  className="flex items-center gap-0.5 rounded-full bg-emerald-500/12 px-1.5 py-px text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
                >
                  <CheckCircleIcon className="h-2.5 w-2.5" />
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AtsVisual() {
  const checks = [
    { label: "Job keywords match", ok: true },
    { label: "Course skills listed", ok: true },
    { label: "Add a measurable result", ok: false },
  ];
  return (
    <div className={`${CARD_VISUAL} flex items-center gap-3 sm:gap-4`}>
      <div className="relative h-16 w-16 shrink-0 sm:h-[72px] sm:w-[72px]">
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--border-color)" strokeWidth="3.5" />
          <circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="97.4"
            strokeDashoffset={97.4 * (1 - 0.86)}
            className="text-emerald-500"
          />
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className="text-lg font-bold tabular-nums text-foreground">86</span>
          <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-muted">ATS</span>
        </span>
      </div>
      <ul className="flex min-w-0 flex-col gap-1.5">
        {checks.map((c) => (
          <li key={c.label} className="flex items-center gap-1.5 text-[11px] text-foreground">
            <span
              className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                c.ok ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
              }`}
            >
              {c.ok ? "✓" : "!"}
            </span>
            <span className="leading-tight">{c.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CoverLetterVisual() {
  return (
    <div className={`${CARD_VISUAL} flex flex-col gap-2`}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-semibold text-foreground">Cover letter</span>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-accent/15 px-1.5 py-px text-[10px] font-semibold text-amber-700 dark:text-accent">
          <SparkleIcon className="h-2.5 w-2.5" /> AI
        </span>
      </div>
      <p className="text-[11px] leading-relaxed text-muted">
        Dear Hiring Team, I recently deployed a three-tier app on Kubernetes with a Terraform-built AWS network
        <span className="ml-0.5 inline-block h-3 w-[2px] translate-y-0.5 animate-pulse bg-accent motion-reduce:animate-none" />
      </p>
      <div className="flex flex-col gap-1">
        <span className="h-1.5 w-full rounded-full bg-foreground/10" />
        <span className="h-1.5 w-4/5 rounded-full bg-foreground/10" />
      </div>
    </div>
  );
}

/** Same colouring as the real result screen (components/career/mock-interview.tsx). */
function scoreTone(score: number, max: number) {
  const pct = score / max;
  if (pct >= 0.75) return "text-emerald-700 dark:text-emerald-400";
  if (pct >= 0.5) return "text-amber-700 dark:text-amber-300";
  return "text-red-700 dark:text-red-400";
}

function scoreBar(score: number, max: number) {
  const pct = score / max;
  if (pct >= 0.75) return "bg-emerald-500";
  if (pct >= 0.5) return "bg-amber-500";
  return "bg-red-500";
}

function InterviewVisual() {
  const overall = 81;
  const answers = [
    { q: "Q1", label: "Docker networking", score: 9 },
    { q: "Q2", label: "Pod scheduling", score: 8 },
    { q: "Q3", label: "Troubleshooting", score: 7 },
  ];
  return (
    <div className={`${CARD_VISUAL} flex flex-col gap-2`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[11px] font-semibold text-foreground">
          <span className="sm:hidden">Kubernetes interview</span>
          <span className="max-sm:hidden">Mock interview · Kubernetes</span>
        </span>
        <span className={`shrink-0 text-lg font-bold tabular-nums ${scoreTone(overall, 100)}`}>
          {overall}
          <span className="text-[11px] font-medium text-muted">/100</span>
        </span>
      </div>
      {answers.map((a) => (
        <div key={a.q} className="flex items-center gap-2">
          <span className="w-5 shrink-0 text-[10px] font-semibold text-muted">{a.q}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11px] text-foreground">{a.label}</span>
            <span className="mt-0.5 block h-1 overflow-hidden rounded-full bg-foreground/10">
              <span className={`block h-full rounded-full ${scoreBar(a.score, 10)}`} style={{ width: `${a.score * 10}%` }} />
            </span>
          </span>
          <span className={`shrink-0 text-[11px] font-semibold tabular-nums ${scoreTone(a.score, 10)}`}>{a.score}/10</span>
        </div>
      ))}
    </div>
  );
}

/** A mock-test pack as the homepage needs it (from `GET /api/mock-tests`). */
export type HomeMockPack = { code: string; title: string };

/** The pack that ships with the site (backend/app/scripts/data/mock_tests). */
const FALLBACK_PACKS: HomeMockPack[] = [{ code: "SAA-C03", title: "AWS Solutions Architect" }];

function MockTestsVisual({ packs }: { packs: HomeMockPack[] }) {
  const shown = (packs.length ? packs : FALLBACK_PACKS).slice(0, 3);
  return (
    <div className={`${CARD_VISUAL} flex flex-col divide-y divide-border py-1`}>
      {shown.map((p) => (
        <div key={p.code + p.title} className="flex items-center justify-between gap-2 py-1.5">
          <span className="flex min-w-0 items-center gap-2">
            <QuizIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
            <span className="min-w-0">
              <span className="block text-[11px] font-medium leading-snug text-foreground">{p.title}</span>
              {p.code && <span className="block text-[10px] text-muted">{p.code}</span>}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-emerald-500/12 px-1.5 py-px text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
            Included
          </span>
        </div>
      ))}
      {shown.length < 3 && (
        <div className="flex items-center gap-2 py-1.5 text-[11px] text-muted">
          <SparkleIcon className="h-3.5 w-3.5 shrink-0" />
          More exams added regularly
        </div>
      )}
    </div>
  );
}

/** Phase 9a: Premium includes every course. Illustrative course rows. */
function CoursesVisual({ count }: { count: number }) {
  const rows = [
    { title: "AWS Foundation", done: 72 },
    { title: "Docker Zero to Pro", done: 40 },
    { title: "Azure Foundation", done: 12 },
  ];
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r, i) => (
        <div key={r.title} className={`${CARD_VISUAL} flex flex-col gap-1.5 ${i === 2 ? "opacity-70" : ""}`}>
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[13px] font-semibold text-foreground">{r.title}</p>
            <span className="text-[10px] font-medium tabular-nums text-muted">{r.done}%</span>
          </div>
          <span className="h-1.5 overflow-hidden rounded-full bg-border">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${r.done}%` }} />
          </span>
        </div>
      ))}
      {count > 3 && <p className="text-center text-[11px] font-medium text-muted">+ {count - 3} more courses</p>}
    </div>
  );
}

function benefits(packs: HomeMockPack[], courseCount: number): { title: string; text: string; visual: React.ReactNode }[] {
  return [
  {
    title: "Every course included",
    text:
      courseCount > 1
        ? `All ${courseCount} courses with their labs, quizzes and certificates, for as long as your Premium is active.`
        : "Every course with its labs, quizzes and certificates, for as long as your Premium is active.",
    visual: <CoursesVisual count={courseCount} />,
  },
  {
    title: "Jobs matched to your skills",
    text: "Openings ranked by how well they fit the skills you've proven in your courses.",
    visual: <JobsVisual />,
  },
  {
    title: "CV check with an ATS score",
    text: "See how your CV reads to hiring software and exactly what to fix.",
    visual: <AtsVisual />,
  },
  {
    title: "AI cover letters",
    text: "A tailored letter for each job, written from your real projects.",
    visual: <CoverLetterVisual />,
  },
  {
    title: "AI mock interviews",
    text: "Answer real interview questions for the role you want and get every answer scored out of 10, with feedback and a model answer.",
    visual: <InterviewVisual />,
  },
  {
    title: "Every certification mock test",
    text: "Full timed exams for the certifications employers ask for, with an AI tutor that explains your mistakes.",
    visual: <MockTestsVisual packs={packs} />,
  },
  ];
}

/* ---------- Upsell section (visitors and free learners) ---------- */

function savingPercent(monthly: number, yearly: number): number {
  if (!(monthly > 0) || !(yearly > 0)) return 0;
  const pct = Math.round((1 - yearly / (monthly * 12)) * 100);
  return pct > 0 ? pct : 0;
}

export function PremiumSection({ status, packs = [] }: { status: PremiumStatus; packs?: HomeMockPack[] }) {
  const monthly = Number(status.monthly_price);
  const yearly = Number(status.yearly_price);
  const save = savingPercent(monthly, yearly);
  const perMonth = yearly > 0 ? Math.round(yearly / 12) : 0;

  return (
    <section id="premium" aria-labelledby="home-premium-title" className="mx-auto w-full max-w-7xl scroll-mt-20 px-6 pt-16 sm:pt-20">
      <div className="relative overflow-hidden rounded-3xl border border-accent/30 bg-surface">
        {/* Soft gold glow, top corner -- the site's accent, nothing new. */}
        <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-accent/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-72 w-72 rounded-full bg-accent/5 blur-3xl" />

        {/* Desktop: payoff left, price + CTA right, tiles below. Phones: payoff,
            the swipeable tiles, then the price and the one CTA (order-last). */}
        <div className="relative grid grid-cols-[minmax(0,1fr)] gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:items-center lg:gap-x-10 lg:p-10">
          <div className="flex flex-col gap-3">
            <p className="flex w-fit items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-accent">
              <SparkleIcon className="h-3.5 w-3.5" /> {status.name || "Premium"}
            </p>
            <h2 id="home-premium-title" className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              Every course, plus the tools that get you <span className="text-accent">hired</span>.
            </h2>
            <p className="max-w-xl text-muted">
              One plan for everything: every course on the site, every certification mock test, jobs matched to your
              skills, a stronger CV and interview practice.
            </p>
          </div>

          <div className="order-last flex flex-col gap-3 rounded-2xl border border-border bg-background/70 p-4 backdrop-blur-sm sm:order-none">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-border bg-surface px-3 py-2.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Monthly</p>
                <p className="text-xl font-bold tabular-nums text-foreground">
                  {formatMoney(status.monthly_price, "INR")}
                  {status.autopay_available && <span className="text-xs font-medium text-muted">/month</span>}
                </p>
              </div>
              <div className="relative rounded-xl border border-accent/60 bg-accent/10 px-3 py-2.5">
                {save > 0 && (
                  <span className="absolute -top-2.5 right-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                    Save {save}%
                  </span>
                )}
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">1 year</p>
                <p className="text-xl font-bold tabular-nums text-foreground">{formatMoney(status.yearly_price, "INR")}</p>
              </div>
            </div>
            <p className="text-balance text-center text-xs text-muted">
              {status.autopay_available ? (
                <span className="whitespace-nowrap">Monthly auto-pay, cancel anytime</span>
              ) : (
                <>
                  <span className="whitespace-nowrap">One-time payment</span> ·{" "}
                  <span className="whitespace-nowrap">no auto-renewal</span>
                </>
              )}
              {perMonth > 0 && (
                <>
                  {" "}· <span className="whitespace-nowrap">1 year ≈ {formatMoney(perMonth, "INR")}/month</span>
                </>
              )}
            </p>
            <Link
              href="/premium?from=home"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-base font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Get Premium <span aria-hidden>&rarr;</span>
            </Link>
          </div>

          {/* Benefit tiles: a swipeable row on phones, a grid from tablet up.
              Focusable so keyboard users can scroll it while it swipes. */}
          <div className="flex flex-col gap-3 lg:col-span-2">
            <ul
              tabIndex={0}
              aria-label="Premium benefits"
              className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden"
            >
              {benefits(packs, status.course_count ?? 0).map((b) => (
                <li
                  key={b.title}
                  className="flex w-[86%] max-w-[320px] shrink-0 snap-start flex-col gap-4 rounded-2xl border border-border bg-surface/80 p-4 sm:w-auto sm:max-w-none"
                >
                  <div aria-hidden className="pointer-events-none flex min-h-[176px] select-none flex-col justify-center">
                    {b.visual}
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{b.title}</h3>
                    <p className="mt-1 text-sm text-muted">{b.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="text-center text-xs text-muted">
              <span className="sm:hidden">Swipe to see all six &rarr; · </span>Screens shown are examples.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Members strip ---------- */

const MEMBER_TOOLS = [
  { label: "Jobs for you", href: "/student/career", icon: BriefcaseIcon, tone: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  { label: "CV Builder", href: "/student/cv", icon: NewspaperIcon, tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  { label: "Applications", href: "/student/applications", icon: CheckCircleIcon, tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  { label: "Mock Interviews", href: "/student/interviews", icon: ChatIcon, tone: "bg-violet-500/15 text-violet-700 dark:text-violet-300" },
];

export function PremiumToolsStrip({ name }: { name: string }) {
  return (
    <section aria-labelledby="home-premium-tools" className="mx-auto w-full max-w-7xl px-6 pt-12">
      <div className="flex flex-col gap-4 rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/10 via-surface to-surface p-4 sm:p-5 lg:flex-row lg:items-center lg:gap-6">
        <div className="flex shrink-0 items-center gap-3 lg:w-56">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-amber-700 dark:text-accent">
            <SparkleIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 id="home-premium-tools" className="font-semibold text-foreground">Your Premium tools</h2>
            <p className="text-xs text-muted">{name || "Premium"} is active</p>
          </div>
        </div>
        <ul className="grid flex-1 grid-cols-2 gap-2 lg:grid-cols-4">
          {MEMBER_TOOLS.map(({ label, href, icon: Icon, tone }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full min-h-12 items-center gap-2.5 rounded-xl border border-border bg-background/70 px-3 py-2.5 max-sm:gap-2 max-sm:px-2.5 transition-colors hover:border-accent/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 text-sm font-medium leading-tight text-foreground group-hover:underline">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

