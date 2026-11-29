import Link from "next/link";
import { notFound } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { getSiteFeatures } from "@/lib/site-features";
import type { CareerMatches, CareerSkill } from "@/lib/career";
import { JobMatchCard, MatchesTeaser } from "@/components/career/job-match-card";
import { CheckCircleIcon } from "@/components/ui/icons";
import { OnboardingNudge } from "@/components/onboarding/onboarding-nudge";
import { HubTabs, CAREER_TABS } from "@/components/student/hub-tabs";

export default async function CareerPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  if (!(await getSiteFeatures()).premium_enabled) notFound();
  const { welcome } = await searchParams;
  const [skills, matches] = await Promise.all([
    apiFetch<CareerSkill[]>("/api/career/skills"),
    apiFetch<CareerMatches>("/api/career/matches"),
  ]);
  const verified = skills.filter((s) => s.verified);
  const claimed = skills.filter((s) => !s.verified);

  return (
    <main className="flex w-full flex-1 flex-col gap-8 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={CAREER_TABS} label="Career" />
      {welcome ? (
        <p className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-800 dark:text-emerald-300">
          <CheckCircleIcon className="h-5 w-5 shrink-0" />
          You&apos;re all set. Jobs for your target roles are marked below; open one to check if you&apos;re ready and tailor your CV.
        </p>
      ) : (
        <OnboardingNudge />
      )}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Career</h1>
        <p className="mt-1 text-sm text-muted">
          Your skills grow automatically as you complete courses and pass mock exams. Jobs are matched against them.
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Your skills</h2>
        {skills.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
            Complete a course or pass a mock exam to earn your first verified skills. You can also add skills on{" "}
            <Link href="/student/profile" className="text-accent underline">your profile</Link>.
          </p>
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
            {verified.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {verified.map((s) => (
                  <span
                    key={s.name}
                    title={`Verified by: ${s.sources.map((x) => x.title).join(", ")}`}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-sm font-medium text-emerald-700 dark:text-emerald-400"
                  >
                    <CheckCircleIcon className="h-3.5 w-3.5" />
                    {s.name}
                  </span>
                ))}
              </div>
            )}
            {claimed.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted">Added by you:</span>
                {claimed.map((s) => (
                  <span key={s.name} className="rounded-full bg-background px-3 py-1 text-sm text-foreground">
                    {s.name}
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-muted">
              <CheckCircleIcon className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
              Verified skills count fully in job matches; skills you add yourself count half.{" "}
              <Link href="/student/profile" className="text-accent underline">Edit profile skills</Link>
            </p>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Jobs matched to you</h2>
        {matches.premium ? (
          matches.matches.length === 0 ? (
            <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">No open jobs right now. Check back soon.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {matches.matches.map((m) => (
                <li key={m.job_id}>
                  <JobMatchCard match={m} />
                </li>
              ))}
            </ul>
          )
        ) : (
          <MatchesTeaser goodMatches={matches.good_matches} totalJobs={matches.total_jobs} bestScore={matches.best_score} />
        )}
      </section>
    </main>
  );
}
