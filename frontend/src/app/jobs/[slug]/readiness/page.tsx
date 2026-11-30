import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { apiFetch, ApiError } from "@/lib/api-client";
import { getSiteFeatures } from "@/lib/site-features";
import { getPremiumStatus, rupees, shouldUpsell } from "@/lib/premium-status";
import type { JobReadiness } from "@/lib/career";
import type { Job } from "@/lib/types";
import type { ApplyKit } from "@/lib/career-tools";
import { JobAssessment } from "@/components/career/job-assessment";
import { JobCoach } from "@/components/career/job-coach";
import { AtsPanel, CoverLetterPanel, StartInterviewButton, TrackApplication } from "@/components/career/apply-kit";
import { UpgradeNudge } from "@/components/premium/upgrade-nudge";
import {
  ChatIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  FileTextIcon,
  GraduationCapIcon,
  InfoIcon,
  MailIcon,
  MapPinIcon,
  PencilIcon,
  QuizIcon,
  RouteIcon,
  SparkleIcon,
  UsersIcon,
  XCircleIcon,
} from "@/components/ui/icons";

export const metadata: Metadata = { title: "Job readiness", robots: { index: false, follow: false } };

const TONE = {
  ready: {
    card: "border-emerald-500/40 bg-gradient-to-br from-emerald-500/15 via-surface to-surface",
    text: "text-emerald-700 dark:text-emerald-400",
    bar: "bg-emerald-500",
  },
  almost: {
    card: "border-amber-500/40 bg-gradient-to-br from-amber-500/15 via-surface to-surface",
    text: "text-amber-700 dark:text-amber-300",
    bar: "bg-amber-500",
  },
  not_yet: {
    card: "border-red-500/40 bg-gradient-to-br from-red-500/15 via-surface to-surface",
    text: "text-red-700 dark:text-red-400",
    bar: "bg-red-500",
  },
};
const LABEL = { ready: "Ready to apply", almost: "Almost ready", not_yet: "Not yet ready" };

function scoreTone(n: number) {
  if (n >= 75) return "text-emerald-700 dark:text-emerald-400";
  if (n >= 50) return "text-amber-700 dark:text-amber-300";
  return "text-red-700 dark:text-red-400";
}

function Section({
  id,
  title,
  icon,
  aside,
  children,
}: {
  id: string;
  title: string;
  icon: React.ReactNode;
  /** Small text or link at the right of the heading. */
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex min-w-0 scroll-mt-24 flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${id}-title`} className="flex items-center gap-2.5 text-base font-semibold text-foreground sm:text-lg">
          <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
            {icon}
          </span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Score({ label, value, bar }: { label: string; value: number | null; bar: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-border bg-background/60 p-2.5">
      <p className="text-xl font-bold tabular-nums leading-none text-foreground sm:text-2xl">
        {value ?? "–"}
        {value !== null && <span className="text-sm font-semibold text-muted">%</span>}
      </p>
      <div
        className="h-1 overflow-hidden rounded-full bg-border"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value ?? 0}
        aria-valuetext={value === null ? "Not taken yet" : `${value}%`}
      >
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${value ?? 0}%` }} />
      </div>
      <p className="truncate text-[11px] font-medium text-muted">{label}</p>
    </div>
  );
}

const CARD = "rounded-2xl border border-border bg-surface p-4 shadow-sm";
const QUICK =
  // Phones: three icon-over-label tiles in a row. lg sidebar: full-width rows.
  "inline-flex min-h-16 w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2 py-2 text-center text-xs font-medium leading-tight text-foreground transition-colors hover:border-accent/60 hover:bg-accent/5 disabled:opacity-60 sm:text-sm lg:min-h-10 lg:flex-row lg:justify-start lg:gap-2 lg:px-3 lg:py-0 lg:text-left";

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
  const [kit, job, premium] = await Promise.all([
    r.premium ? apiFetch<ApplyKit>(`/api/jobs/${slug}/apply-kit`).catch(() => null) : Promise.resolve(null),
    apiFetch<Job>(`/api/jobs/${slug}`).catch(() => null),
    r.premium ? Promise.resolve(null) : getPremiumStatus(),
  ]);

  const tone = TONE[r.verdict.label];
  const totalSkills = r.matched.length + r.missing.length;
  const posting =
    job?.apply_method === "EXTERNAL_LINK" && job.apply_url
      ? { href: job.apply_url, label: `View posting on ${job.company_name}'s site`, external: true }
      : job?.apply_email
        ? { href: `mailto:${job.apply_email}`, label: `Email ${job.company_name} to apply`, external: false }
        : null;
  const ats = kit?.ats ?? null;

  const jumps = r.premium
    ? [
        { id: "skills", label: "Skills" },
        ...(kit ? [{ id: "cv-check", label: "CV check" }] : []),
        { id: "assessment", label: "Assessment" },
        ...(r.interview_questions.length > 0 ? [{ id: "interview-questions", label: "Interview questions" }] : []),
        { id: "mock-interview", label: "Mock interview" },
        ...(kit ? [{ id: "cover-letter", label: "Cover letter" }] : []),
        { id: "coach", label: "AI coach" },
      ]
    : [];

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 lg:gap-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
          <Link href="/jobs" className="shrink-0 hover:text-foreground">Jobs</Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <Link href={`/jobs/${slug}`} className="min-w-0 truncate hover:text-foreground">{r.job_title}</Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="shrink-0 text-foreground">Am I eligible?</span>
        </nav>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* Page header: job identity + section jump links. */}
          <header className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:row-start-1">
            <div className="flex min-w-0 items-center gap-3">
              {job &&
                (job.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={job.logo_url} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-border bg-white object-contain p-1" />
                ) : (
                  <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-base font-bold text-accent">
                    {job.company_name.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                ))}
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">Am I eligible?</p>
                <h1 className="text-xl font-bold leading-tight tracking-tight text-foreground sm:text-2xl">{r.job_title}</h1>
                {job && (
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted">
                    <span className="font-medium text-foreground">{job.company_name}</span>
                    {job.location && (
                      <span className="inline-flex min-w-0 items-center gap-1">
                        <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{job.location}</span>
                      </span>
                    )}
                    <span>{job.work_mode.charAt(0) + job.work_mode.slice(1).toLowerCase()}</span>
                  </p>
                )}
              </div>
            </div>
            {jumps.length > 0 && (
              <nav aria-label="On this page" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <ul className="flex w-max gap-1.5 sm:w-auto sm:flex-wrap">
                  {jumps.map((j) => (
                    <li key={j.id}>
                      <a
                        href={`#${j.id}`}
                        className="inline-flex min-h-8 items-center whitespace-nowrap rounded-full border border-border bg-surface px-3 text-xs font-medium text-muted transition-colors hover:border-accent/60 hover:text-foreground"
                      >
                        {j.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </header>

          {/* At-a-glance sidebar: first on phones, sticky on the right from lg. */}
          <aside
            aria-label="Your readiness at a glance"
            className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:p-0.5 lg:pr-1.5"
          >
            <section aria-labelledby="verdict-title" className={`flex flex-col gap-3 rounded-2xl border p-4 shadow-sm ${tone.card}`}>
              <div className="flex items-start gap-3">
                <span aria-hidden className={`mt-0.5 shrink-0 ${tone.text}`}>
                  {r.verdict.label === "not_yet" ? <XCircleIcon className="h-6 w-6" /> : <CheckCircleIcon className="h-6 w-6" />}
                </span>
                <div className="min-w-0">
                  <h2 id="verdict-title" className={`text-lg font-bold leading-tight ${tone.text}`}>{LABEL[r.verdict.label]}</h2>
                  <p className="mt-1 text-sm text-foreground">{r.verdict.text}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Score label="Readiness" value={r.verdict.readiness} bar={tone.bar} />
                <Score label="Skill match" value={r.match_score} bar="bg-accent" />
                <Score label="Assessment" value={r.last_percent} bar="bg-accent" />
              </div>
            </section>

            {r.premium && kit && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className={CARD}>
                  <TrackApplication jobId={kit.job_id} initial={kit.application_status} layout="stacked" />
                </div>

                <section aria-labelledby="ats-summary-title" className={`${CARD} flex flex-col gap-2`}>
                  <h2 id="ats-summary-title" className="text-sm font-semibold text-foreground">CV check (ATS)</h2>
                  {!kit.has_cv ? (
                    <p className="text-sm text-muted">Create your CV to see how it scores for this job.</p>
                  ) : ats ? (
                    <>
                      <div className="flex items-baseline gap-1.5">
                        <span className={`text-3xl font-bold tabular-nums leading-none ${scoreTone(ats.score)}`}>{ats.score}</span>
                        <span className="text-sm text-muted">/100</span>
                        {ats.missing_keywords.length > 0 && (
                          <span className="ml-auto rounded-full bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-400">
                            {ats.missing_keywords.length} missing keyword{ats.missing_keywords.length === 1 ? "" : "s"}
                          </span>
                        )}
                      </div>
                      {ats.verdict && <p className="line-clamp-2 text-sm text-muted">{ats.verdict}</p>}
                    </>
                  ) : (
                    <p className="text-sm text-muted">Not checked yet. See how an applicant tracking system reads your CV.</p>
                  )}
                  <a
                    href={kit.has_cv ? "#cv-check" : "/student/cv"}
                    className="mt-1 inline-flex min-h-9 w-fit items-center gap-1 text-sm font-semibold text-accent hover:text-accent-hover"
                  >
                    {!kit.has_cv ? "Open the CV Builder" : ats ? "See the full CV check" : "Check my CV"}
                    <ChevronRightIcon className="h-3.5 w-3.5" />
                  </a>
                </section>
              </div>
            )}

            {r.premium && (
              <section aria-labelledby="quick-title" className={`${CARD} flex flex-col gap-2`}>
                <h2 id="quick-title" className="text-sm font-semibold text-foreground">Quick actions</h2>
                <div className={`grid gap-2 lg:grid-cols-1 ${kit ? "grid-cols-3" : "grid-cols-2"}`}>
                  <Link href={`/student/cv?job=${slug}`} className={QUICK}>
                    <span aria-hidden className="text-accent"><PencilIcon className="h-4 w-4" /></span>
                    Tailor my CV
                  </Link>
                  {kit && (
                    <a href="#cover-letter" className={QUICK}>
                      <span aria-hidden className="text-accent"><MailIcon className="h-4 w-4" /></span>
                      Write cover letter
                    </a>
                  )}
                  <StartInterviewButton
                    slug={slug}
                    label="Start mock interview"
                    block
                    className={QUICK}
                    icon={<span aria-hidden className="text-accent"><UsersIcon className="h-4 w-4" /></span>}
                  />
                </div>
              </section>
            )}

            {posting && (
              <a
                href={posting.href}
                {...(posting.external ? { target: "_blank", rel: "noreferrer" } : {})}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-center text-sm font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent-hover"
              >
                {posting.label}
                {posting.external ? <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" /> : <MailIcon className="h-3.5 w-3.5 shrink-0" />}
                {posting.external && <span className="sr-only">(opens in a new tab)</span>}
              </a>
            )}
          </aside>

          {/* Main column: the work. */}
          <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-start-2 lg:gap-5">
            {!r.premium ? (
              premium && shouldUpsell(premium) ? (
                <UpgradeNudge
                  title="Unlock the full readiness check for this job"
                  text="See exactly what stands between you and this role, and practise until you're ready."
                  perks={[
                    "The role's skills assessment and the courses that close your gaps",
                    "Likely interview questions with model answers, plus a mock interview",
                    "ATS check, tailored CV and cover letter, and an AI coach for this role",
                  ]}
                  price={`${rupees(premium.monthly_price)} / 30 days`}
                  from="job-readiness"
                />
              ) : (
                <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
                  The full readiness check for this job is part of Premium Career.{" "}
                  <Link href="/premium?from=job-readiness" className="font-semibold text-accent hover:text-accent-hover">Learn more →</Link>
                </p>
              )
            ) : (
              <>
                <Section
                  id="skills"
                  title="Your skills for this role"
                  icon={<GraduationCapIcon className="h-4 w-4" />}
                  aside={
                    totalSkills > 0 && (
                      <span className="text-xs font-medium text-muted">
                        {r.matched.length} of {totalSkills} skills
                      </span>
                    )
                  }
                >
                  {totalSkills > 0 && (
                    <div className="h-1.5 overflow-hidden rounded-full bg-border" aria-hidden>
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(r.matched.length / totalSkills) * 100}%` }} />
                    </div>
                  )}
                  {r.matched.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">You have</p>
                      <div className="flex flex-wrap gap-1.5">
                        {r.matched.map((s) => (
                          <span key={s} className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircleIcon className="h-3 w-3" />
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {r.missing.length > 0 ? (
                    <div className="flex flex-col gap-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">To learn</p>
                      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        {r.missing.map((s) => {
                          const course = r.gap_courses[s];
                          return (
                            <li key={s}>
                              {course ? (
                                <Link
                                  href={course.url}
                                  className="group flex h-full items-center gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:border-accent/60"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-foreground">{s}</p>
                                    <p className="truncate text-xs text-muted">
                                      Learn it: <span className="font-medium text-accent group-hover:text-accent-hover">{course.title}</span>
                                    </p>
                                  </div>
                                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted group-hover:text-accent" />
                                </Link>
                              ) : (
                                <a
                                  href="#coach"
                                  className="flex h-full items-center gap-3 rounded-xl border border-dashed border-border bg-background p-3 transition-colors hover:border-accent/60"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-foreground">{s}</p>
                                    <p className="text-xs text-muted">No course yet: ask the AI coach how to learn it</p>
                                  </div>
                                  <SparkleIcon className="h-4 w-4 shrink-0 text-muted" />
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-sm text-emerald-700 dark:text-emerald-400">You have every skill this job lists.</p>
                  )}
                </Section>

                {kit && (
                  <Section id="cv-check" title="CV check (ATS score)" icon={<FileTextIcon className="h-4 w-4" />}>
                    <AtsPanel slug={slug} hasCv={kit.has_cv} initial={kit.ats} />
                  </Section>
                )}

                <Section
                  id="assessment"
                  title="Skills assessment"
                  icon={<QuizIcon className="h-4 w-4" />}
                  aside={
                    r.attempts > 0 && <span className="text-xs font-medium text-muted">{r.attempts} attempt{r.attempts === 1 ? "" : "s"}</span>
                  }
                >
                  {r.assessment_status === "ready" ? (
                    <JobAssessment slug={slug} count={r.question_count} lastPercent={r.last_percent} />
                  ) : (
                    <p className="flex items-start gap-2 text-sm text-muted">
                      <InfoIcon className="mt-0.5 h-4 w-4 shrink-0" />
                      {r.assessment_status === "pending"
                        ? "The assessment for this job is being prepared. Check back in a minute."
                        : "An assessment isn't available for this job yet. Practise with the mock interview and the AI coach below meanwhile."}
                    </p>
                  )}
                </Section>

                {r.interview_questions.length > 0 && (
                  <Section
                    id="interview-questions"
                    title="Interview questions to practise"
                    icon={<ChatIcon className="h-4 w-4" />}
                    aside={<span className="text-xs font-medium text-muted">{r.interview_questions.length} questions</span>}
                  >
                    <ul className="flex flex-col gap-2">
                      {r.interview_questions.map((q, i) => (
                        <li key={i}>
                          <details className="group rounded-xl border border-border bg-background open:border-accent/40">
                            <summary className="flex cursor-pointer list-none items-start gap-3 p-3 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
                              <span className="min-w-0 flex-1">
                                {q.question}
                                {q.skill && <span className="ml-2 inline-block rounded-full bg-surface px-2 py-0.5 text-[11px] font-normal text-muted">{q.skill}</span>}
                              </span>
                              <ChevronRightIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-90" />
                            </summary>
                            <p className="px-3 pb-3 text-sm text-muted">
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
                  <Section id="prepare" title="How to prepare" icon={<RouteIcon className="h-4 w-4" />}>
                    <ul className="grid grid-cols-1 gap-2 text-sm text-foreground md:grid-cols-2">
                      {r.prep_tips.map((t) => (
                        <li key={t} className="flex items-start gap-2 rounded-lg bg-background p-2.5">
                          <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  </Section>
                )}

                <Section id="mock-interview" title="Mock interview" icon={<UsersIcon className="h-4 w-4" />}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-muted sm:max-w-prose">
                      Practise a real interview for this role: the AI asks one question at a time, scores each answer out of 10
                      and tells you what a strong answer covers.
                    </p>
                    <div className="shrink-0">
                      <StartInterviewButton slug={slug} />
                    </div>
                  </div>
                </Section>

                {kit && (
                  <Section id="cover-letter" title="Cover letter" icon={<MailIcon className="h-4 w-4" />}>
                    <CoverLetterPanel slug={slug} hasCv={kit.has_cv} kit={kit} />
                  </Section>
                )}

                <Section id="coach" title="AI coach for this role" icon={<SparkleIcon className="h-4 w-4" />}>
                  <JobCoach slug={slug} />
                </Section>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
