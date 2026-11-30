import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OnboardingNudge } from "@/components/onboarding/onboarding-nudge";
import { ProfileExtrasCard } from "@/components/onboarding/profile-extras-card";
import { CareerSnapshot } from "@/components/student/dashboard/career-snapshot";
import { CARD, FOCUS, ICON_TILE, ProgressRing, SeeAllLink, plural } from "@/components/student/dashboard/ui";
import {
  BookOpenIcon,
  BriefcaseIcon,
  ChatIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  FileTextIcon,
  InfoIcon,
  SendIcon,
  ShieldCheckIcon,
} from "@/components/ui/icons";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { CareerHome, CareerMatches, JobMatch, SkillToLearn } from "@/lib/career";
import { APP_STATUS } from "@/lib/career-tools";
import { cvChecks, cvScore, type CvResponse } from "@/lib/cv";
import { requireRole } from "@/lib/dal";
import { getPremiumStatus, rupees } from "@/lib/premium-status";
import { getSiteFeatures } from "@/lib/site-features";

export const metadata: Metadata = { title: "Career home", robots: { index: false } };

const BTN = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover ${FOCUS}`;
const BTN_GHOST = `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-background ${FOCUS}`;

function CardHead({
  icon: Icon,
  title,
  tone,
  action,
  id,
}: {
  icon: typeof BriefcaseIcon;
  title: string;
  tone: string;
  action?: React.ReactNode;
  id: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="flex min-w-0 items-center gap-2.5 text-base font-semibold tracking-tight text-foreground">
        <span aria-hidden="true" className={`${ICON_TILE} ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
        <span className="truncate">{title}</span>
      </h2>
      {action && <span className="shrink-0">{action}</span>}
    </div>
  );
}

function scoreTone(score: number) {
  if (score >= 75) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  if (score >= 50) return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
  return "bg-background text-muted";
}

function JobRow({ job, showScore = true }: { job: JobMatch; showScore?: boolean }) {
  // No verified skills yet (P6-09): a 0% badge says nothing, so show the job's
  // skills to learn as chips instead.
  const scored = showScore || job.score > 0;
  const missing = job.missing.slice(0, scored ? 2 : 3);
  return (
    <Link
      href={`/jobs/${job.slug}`}
      className={`group flex min-w-0 items-start gap-3 rounded-xl border border-border bg-background/60 p-3.5 transition-colors hover:border-accent/70 ${FOCUS}`}
    >
      {scored ? (
        <span
          className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-sm font-bold tabular-nums ${scoreTone(job.score)}`}
          aria-label={`${job.score}% skills match`}
        >
          {job.score}%
        </span>
      ) : (
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300">
          <BriefcaseIcon className="h-5 w-5" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 text-sm font-semibold text-foreground group-hover:text-accent">{job.title}</span>
        <span className="truncate text-xs text-muted">
          {job.company_name}
          {job.location ? ` · ${job.location}` : ""}
        </span>
        <span className="flex flex-wrap gap-1.5">
          {job.target_fit && (
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-foreground">Your target role</span>
          )}
          {(job.fit_notes ?? []).map((n) => (
            <span key={n} className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              {n}
            </span>
          ))}
          {missing.length > 0 &&
            (scored ? (
              <span className="text-[11px] text-muted">
                To learn: <span className="font-medium text-foreground">{missing.join(", ")}</span>
                {job.missing.length > missing.length ? ` +${job.missing.length - missing.length}` : ""}
              </span>
            ) : (
              <>
                <span className="sr-only">Skills to learn:</span>
                {missing.map((m) => (
                  <span key={m} className="rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-foreground">
                    {m}
                  </span>
                ))}
                {job.missing.length > missing.length && (
                  <span className="px-0.5 py-0.5 text-[11px] text-muted">+{job.missing.length - missing.length} more</span>
                )}
              </>
            ))}
        </span>
      </span>
      <ChevronRightIcon className="mt-3 h-4 w-4 shrink-0 text-muted group-hover:text-accent" />
    </Link>
  );
}

/** P6-09: shown instead of 0% scores until a member has a verified skill. */
function SkillsToLearn({ skills }: { skills: SkillToLearn[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-dashed border-accent/50 bg-accent/5 p-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-foreground">Verify your skills to see how well you match</p>
        <p className="text-sm text-muted">
          Verified skills (from courses you finish and mock exams you pass) count fully; skills you add yourself count
          half.
          {skills.length > 0 ? " These are the skills the jobs that fit you ask for most:" : ""}
        </p>
      </div>
      {skills.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Skills to learn">
          {skills.map((s) => (
            <li key={s.name} className="min-w-0">
              {s.course_url ? (
                <Link
                  href={s.course_url}
                  title={s.course_title ? `Learn it: ${s.course_title}` : undefined}
                  className={`inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full border border-accent/40 bg-surface px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:border-accent hover:text-accent ${FOCUS}`}
                >
                  <BookOpenIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
                  <span className="truncate">{s.name}</span>
                </Link>
              ) : (
                <span className="inline-flex min-h-8 max-w-full items-center rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground">
                  <span className="truncate">{s.name}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <Link href="/student/my-courses" className={BTN}>
          Finish a course
        </Link>
        <Link href="/student/career" className={BTN_GHOST}>
          <ShieldCheckIcon className="h-4 w-4" /> Your skills
        </Link>
      </div>
    </div>
  );
}

function band(score: number) {
  if (score >= 85) return "Excellent";
  if (score >= 65) return "Good";
  if (score >= 40) return "Getting there";
  return "Needs work";
}

function CvCard({ cv, hasCv }: { cv: CvResponse | null; hasCv: boolean }) {
  const checks = cv ? cvChecks(cv.data) : [];
  const score = cv ? cvScore(checks) : 0;
  const nextFix = [...checks].filter((c) => !c.ok).sort((a, b) => b.points - a.points)[0];
  return (
    <section aria-labelledby="home-cv" className={`${CARD} flex flex-col gap-4 p-5`}>
      <CardHead id="home-cv" icon={FileTextIcon} title="Your CV" tone="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" />
      {!cv ? (
        <p className="text-sm text-muted">Couldn&apos;t load your CV right now.</p>
      ) : !hasCv ? (
        <>
          <p className="text-sm text-muted">
            No CV yet. Upload yours and we read it in, or build one from your verified skills in a few minutes.
          </p>
          <Link href="/student/cv" className={`${BTN} mt-auto w-full sm:w-fit`}>
            Create your CV
          </Link>
        </>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <ProgressRing percent={score} size={64} label="CV score" strokeClass="stroke-emerald-500" />
            <div className="flex min-w-0 flex-col">
              <span className="text-xs text-muted">CV score</span>
              <span className="text-base font-semibold text-foreground">{band(score)}</span>
            </div>
          </div>
          {nextFix ? (
            <p className="rounded-xl bg-background/70 p-3 text-sm text-foreground">
              <span className="font-semibold">Next fix (+{nextFix.points}):</span> {nextFix.fix}
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-sm text-foreground">
              <CheckCircleIcon className="h-4 w-4 text-success" /> Every check passes. Tailor it to each job you apply for.
            </p>
          )}
          <Link href="/student/cv" className={`${BTN_GHOST} mt-auto w-full sm:w-fit`}>
            {nextFix ? "Fix it in CV Builder" : "Open CV Builder"}
          </Link>
        </>
      )}
    </section>
  );
}

function InterviewCard({ iv }: { iv: CareerHome["interview"] }) {
  const practise = iv.role ? `/student/interviews?role=${encodeURIComponent(iv.role)}` : "/student/interviews";
  return (
    <section aria-labelledby="home-interview" className={`${CARD} flex flex-col gap-4 p-5`}>
      <CardHead id="home-interview" icon={ChatIcon} title="Next mock interview" tone="bg-violet-500/15 text-violet-700 dark:text-violet-300" />
      {iv.in_progress_id ? (
        <>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-foreground">{iv.in_progress_role}</span>
            <span className="text-sm text-muted">
              {iv.answered} of {plural(iv.total, "question")} answered. Pick up where you left off.
            </span>
          </div>
          <Link href={`/student/interviews/${iv.in_progress_id}`} className={`${BTN} mt-auto w-full sm:w-fit`}>
            Continue interview
          </Link>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            {iv.focus && (
              <span className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted">Focus on</span>
                <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 font-semibold text-violet-800 dark:text-violet-200">{iv.focus}</span>
              </span>
            )}
            <span className="text-sm text-foreground">
              {iv.role ? (
                <>
                  Practise for <span className="font-semibold">{iv.role}</span>.
                </>
              ) : (
                "Practise for the role you want."
              )}{" "}
              <span className="text-muted">
                {iv.focus_reason === "weak_area"
                  ? "You marked this as a weak area, so the AI interviewer asks about it first."
                  : iv.focus_reason === "missing"
                    ? "Your best job match asks for it."
                    : "Six questions, each answer scored with feedback."}
              </span>
            </span>
          </div>
          {iv.latest_score !== null && iv.latest_id && (
            <Link href={`/student/interviews/${iv.latest_id}`} className={`flex items-center gap-2 rounded-md text-xs text-muted hover:text-foreground ${FOCUS}`}>
              Last score <span className="font-semibold text-foreground tabular-nums">{iv.latest_score}%</span>
              <span className="truncate">· {iv.latest_role}</span>
            </Link>
          )}
          <Link href={practise} className={`${BTN} mt-auto w-full sm:w-fit`}>
            Practise now
          </Link>
        </>
      )}
    </section>
  );
}

function ApplicationsCard({ apps }: { apps: CareerHome["applications"] }) {
  return (
    <section aria-labelledby="home-apps" className={`${CARD} flex flex-col gap-4 p-5`}>
      <CardHead
        id="home-apps"
        icon={SendIcon}
        title="Applications"
        tone="bg-amber-500/15 text-amber-700 dark:text-amber-300"
        action={<SeeAllLink href="/student/applications">Tracker</SeeAllLink>}
      />
      {apps.total === 0 ? (
        <p className="text-sm text-muted">
          Nothing tracked yet. Save a job you like and mark it Applied when you apply; we&apos;ll remind you to follow up.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label="Applications by stage">
          {APP_STATUS.map((s) => (
            <li key={s.key} className="flex flex-col gap-0.5 rounded-xl border border-border bg-background/60 px-3 py-2.5">
              <strong className="text-xl font-bold tabular-nums text-foreground">{apps.counts[s.key] ?? 0}</strong>
              <span className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.tone}`}>{s.label}</span>
            </li>
          ))}
        </ul>
      )}
      {apps.follow_ups.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-foreground">Follow-ups due</h3>
          <ul className="flex flex-col gap-2">
            {apps.follow_ups.map((f) => (
              <li key={f.job_id}>
                <Link
                  href={`/jobs/${f.job_slug}`}
                  className={`flex items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/5 px-3 py-2.5 hover:border-amber-500/70 ${FOCUS}`}
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-foreground">{f.job_title}</span>
                    <span className="truncate text-xs text-muted">
                      {f.company_name} · applied {plural(f.days, "day")} ago
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-amber-800 dark:text-amber-300">Follow up</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">A short, polite email to the recruiter a week after applying often gets a reply.</p>
        </div>
      )}
    </section>
  );
}

function ReadinessCard({ r }: { r: CareerHome["readiness"] }) {
  return (
    <section aria-labelledby="home-ready" className={`${CARD} flex flex-col gap-4 p-5`}>
      <CardHead id="home-ready" icon={ShieldCheckIcon} title="Exam readiness" tone="bg-sky-500/15 text-sky-700 dark:text-sky-300" />
      {!r ? (
        <>
          <p className="text-sm text-muted">Take a timed mock test to see how close you are to passing your certification exam.</p>
          <Link href="/mock-tests" className={`${BTN_GHOST} mt-auto w-full sm:w-fit`}>
            Browse mock tests
          </Link>
        </>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <ProgressRing
              percent={r.percent}
              size={64}
              label="Latest mock test score"
              strokeClass={r.passed ? "stroke-emerald-500" : "stroke-amber-500"}
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-sm font-semibold text-foreground">{r.certification}</span>
              <span className="truncate text-xs text-muted">{r.exam_title}</span>
              <span className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.passed ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-300"}`}>
                {r.passed ? "Passed" : `Pass mark ${r.pass_percent}%`}
              </span>
            </div>
          </div>
          {r.weakest_domain && (
            <p className="text-sm text-foreground">
              <span className="text-muted">Weakest area:</span> <span className="font-medium">{r.weakest_domain}</span>
            </p>
          )}
          <div className="mt-auto flex flex-wrap gap-2">
            <Link href={`/mock-tests/result/${r.attempt_id}`} className={BTN_GHOST}>
              Review answers
            </Link>
            {r.certification_slug && (
              <Link href={`/mock-tests/${r.certification_slug}`} className={`inline-flex min-h-11 items-center rounded-xl px-2 text-sm font-semibold text-accent hover:underline ${FOCUS}`}>
                Try again
              </Link>
            )}
          </div>
        </>
      )}
    </section>
  );
}

async function LockedPreview() {
  const [matches, premium] = await Promise.all([
    apiFetch<CareerMatches>("/api/career/matches?limit=1").catch(() => null),
    getPremiumStatus(),
  ]);
  return (
    <main className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Career home</h1>
        <p className="mt-1 text-sm text-muted">
          With Premium Career this is your job search on one page: best matches, CV score, next mock interview and applications.
        </p>
      </div>
      <CareerSnapshot mode="locked" matches={matches} applications={null} interviews={null} price={premium ? rupees(premium.monthly_price) : null} />
    </main>
  );
}

export default async function CareerHomePage({ searchParams }: { searchParams: Promise<{ welcome?: string; updated?: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  if (!(await getSiteFeatures()).premium_enabled) notFound();
  const { welcome, updated } = await searchParams;

  let home: CareerHome;
  try {
    home = await apiFetch<CareerHome>("/api/career/home");
  } catch (err) {
    if (err instanceof ApiError && err.status === 402) return <LockedPreview />;
    throw err;
  }
  const cv = await apiFetch<CvResponse>("/api/cv").catch(() => null);

  const banner = welcome
    ? "You're all set. Here's your job search on one page; start with your best match."
    : updated
      ? "Thanks, your profile is updated. Matches and interview suggestions now use your answers."
      : null;

  return (
    <main className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      {banner ? (
        <p role="status" className="flex items-start gap-2 rounded-2xl border border-success/40 bg-success/10 p-4 text-sm font-medium text-foreground">
          <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          {banner}
        </p>
      ) : home.extras_needed ? (
        <ProfileExtrasCard />
      ) : (
        !home.onboarding_completed && <OnboardingNudge />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">Career home</h1>
          <p className="mt-1 text-sm text-muted">Your job search on one page. Updated as you learn, apply and practise.</p>
        </div>
        {home.target_roles.length > 0 && (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted">Aiming for</span>
            {home.target_roles.map((r) => (
              <span key={r} className="rounded-full bg-accent/10 px-2.5 py-1 font-semibold text-accent">
                {r}
              </span>
            ))}
            <Link href="/student/onboarding?edit=1" className={`rounded-md px-1 font-medium text-muted underline-offset-2 hover:text-foreground hover:underline ${FOCUS}`}>
              Edit
            </Link>
          </div>
        )}
      </div>

      {/* Jobs and applications on the left; CV, interview and readiness stacked on the right. */}
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2 lg:gap-6">
          <section aria-labelledby="home-jobs" className={`${CARD} flex min-w-0 flex-col gap-4 p-5`}>
            <CardHead
              id="home-jobs"
              icon={BriefcaseIcon}
              title={
                !home.has_verified_skills || (home.top_jobs.length > 0 && home.top_jobs.every((j) => j.score === 0))
                  ? home.target_roles.length > 0
                    ? "Jobs for your target roles"
                    : "Jobs to aim for"
                  : "Top matches for you"
              }
              tone="bg-sky-500/15 text-sky-700 dark:text-sky-300"
              action={<SeeAllLink href="/student/career">All {home.total_jobs}</SeeAllLink>}
            />
            {!home.has_verified_skills && <SkillsToLearn skills={home.skills_to_learn} />}
            {home.top_jobs.length === 0 ? (
              <p className="text-sm text-muted">No open jobs right now. New ones are added every week; we&apos;ll tell you when one matches.</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {home.top_jobs.map((j) => (
                  <li key={j.job_id}>
                    <JobRow job={j} showScore={home.has_verified_skills} />
                  </li>
                ))}
              </ul>
            )}
            <p className="flex items-start gap-1.5 text-xs text-muted">
              <InfoIcon className="mt-px h-3.5 w-3.5 shrink-0" />
              {!home.has_verified_skills
                ? home.target_roles.length > 0
                  ? "Sorted by how well each job fits your target roles and pay, then by fewest skills to learn."
                  : "Sorted by fewest skills to learn. Add target roles in your profile to see the jobs that fit you first."
                : home.good_matches > 0
                  ? `${plural(home.good_matches, "job matches", "jobs match")} half or more of your skills. Finish courses to raise your scores.`
                  : "Scores rise as you finish courses and pass mock exams: verified skills count fully."}
            </p>
          </section>

          <ApplicationsCard apps={home.applications} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          <CvCard cv={cv} hasCv={home.has_cv} />
          <InterviewCard iv={home.interview} />
          <ReadinessCard r={home.readiness} />
        </div>
      </div>
    </main>
  );
}
