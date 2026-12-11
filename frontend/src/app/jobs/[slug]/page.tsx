import type { Metadata } from "next";
import Link from "next/link";

import { requirePlanFeature } from "@/lib/access";
import { apiFetch, apiFetchOrNotFound } from "@/lib/api-client";
import { getSiteFeatures, requireStoreOpenOrMember } from "@/lib/site-features";
import type { JobReadiness } from "@/lib/career";
import { coveredCertification, type MockPack } from "@/lib/mock-tests";
import { getOptionalSession } from "@/lib/dal";
import { Job } from "@/lib/types";
import { formatEmploymentType, formatExperienceRange, formatRelativeDate, formatSalaryRange } from "@/lib/format";
import { CategoryBadge } from "@/components/ui/category-badge";
import { TagChips } from "@/components/ui/tag-chips";
import { SaveJobButton } from "@/components/jobs/save-job-button";
import { RelatedCourses } from "@/components/jobs/related-courses";
import {
  BriefcaseIcon,
  BuildingIcon,
  CalendarIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  MailIcon,
  MapPinIcon,
  TrophyIcon,
} from "@/components/ui/icons";

// Gated behind requirePlanFeature(), which hard-redirects anonymous
// visitors (including crawlers) to /jobs/locked before any content renders
// -- noindex rather than full metadata, since indexing a page crawlers can
// never actually see the content of is a doorway-page anti-pattern.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireStoreOpenOrMember(); // P6-26
  await requirePlanFeature("job_board", "/jobs/locked");
  const session = await getOptionalSession();
  const { slug } = await params;
  const job = await apiFetchOrNotFound<Job>(`/api/jobs/${slug}`);
  // Premium Career: "Am I eligible?" readiness for signed-in learners.
  const readiness =
    session && (await getSiteFeatures()).premium_enabled
      ? await apiFetch<JobReadiness>(`/api/jobs/${slug}/readiness`).catch(() => null)
      : null;
  // Phase 2e: a job that asks for a certification we have mock tests for
  // links to its free readiness check.
  const packs = await apiFetch<MockPack[]>("/api/mock-tests").catch(() => [] as MockPack[]);
  const certPack = coveredCertification(
    [job.title, ...job.tags.map((t) => t.name), job.description ?? ""].join(" "),
    packs,
  );
  const initial = job.company_name.trim().charAt(0).toUpperCase() || "?";
  const salary = formatSalaryRange(job.salary_min, job.salary_max, job.salary_currency);
  const experience = formatExperienceRange(job.experience_min_years, job.experience_max_years);

  const infoStrip: { icon: React.ReactNode; label: string; value: string }[] = [
    { icon: <BriefcaseIcon />, label: "Type", value: formatEmploymentType(job.employment_type) },
    {
      icon: <BuildingIcon />,
      label: "Work mode",
      value: job.work_mode.charAt(0) + job.work_mode.slice(1).toLowerCase(),
    },
    { icon: <CalendarIcon />, label: "Posted", value: formatRelativeDate(job.created_at) },
  ];
  if (job.location) {
    infoStrip.push({ icon: <MapPinIcon />, label: "Location", value: job.location });
  }
  if (experience) {
    infoStrip.push({ icon: <BriefcaseIcon />, label: "Experience", value: experience });
  }

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <Link href="/jobs" className="hover:text-foreground">
            Job Opportunities
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-foreground">{job.title}</span>
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-5">
            <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-5 text-white sm:p-7 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryBadge category={job.category} variant="on-color" />
                  <TagChips tags={job.tags} variant="on-color" />
                </div>
                <SaveJobButton jobId={job.id} initialSaved={job.is_saved} isLoggedIn={!!session} variant="button" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{job.title}</h1>
              {salary && <p className="text-lg font-semibold text-white/90">{salary}</p>}
              <div className="mt-1 flex items-center gap-3">
                {job.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={job.logo_url}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-full border border-white/30 bg-white object-contain p-1"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-semibold">
                    {initial}
                  </span>
                )}
                <div>
                  <p className="text-sm font-medium">{job.company_name}</p>
                  <p className="text-xs text-white/70">Hiring company</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:grid-cols-3">
              {infoStrip.map((item) => (
                <div key={item.label} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                    {item.icon}
                  </span>
                  <div className="flex flex-col leading-tight">
                    <span className="text-xs text-muted">{item.label}</span>
                    <span className="text-sm font-semibold text-foreground">{item.value}</span>
                  </div>
                </div>
              ))}
            </div>

            {job.description && (
              <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground">About this role</h2>
                <div
                  className="prose prose-sm dark:prose-invert max-w-none text-foreground"
                  dangerouslySetInnerHTML={{ __html: job.description }}
                />
              </section>
            )}

            <RelatedCourses categoryId={job.category?.id} />
          </div>

          <aside className="flex h-fit flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
            <div className="flex items-center gap-3">
              {job.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={job.logo_url}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-full border border-border object-contain p-1"
                />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-sm font-semibold text-accent">
                  {initial}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{job.company_name}</p>
                <p className="text-xs text-muted">Hiring company</p>
              </div>
            </div>

            {readiness && (
              <Link
                href={`/jobs/${job.slug}/readiness`}
                className="flex flex-col gap-1 rounded-xl border border-accent/40 bg-accent/5 p-3 hover:bg-accent/10"
              >
                <span className="text-xs font-semibold uppercase tracking-wide text-accent">Am I eligible?</span>
                <span className="text-sm text-foreground">
                  Your readiness: <strong>{readiness.verdict.readiness}%</strong> ({readiness.match_score}% skill match)
                </span>
                <span className="text-xs text-muted">
                  {readiness.premium
                    ? "Take the role's assessment, see your gaps and practise interview questions →"
                    : "See what to learn and practise for this role with Premium →"}
                </span>
              </Link>
            )}

            {certPack && (
              <Link
                href={`/mock-tests/${certPack.certification_slug}`}
                className="flex items-start gap-2 rounded-xl border border-border bg-background p-3 text-sm hover:border-accent/60"
              >
                <TrophyIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span className="min-w-0">
                  <span className="block font-medium text-foreground">This role asks for {certPack.exam_code}</span>
                  <span className="block text-xs text-muted">Check your readiness with a free 15-question test →</span>
                </span>
              </Link>
            )}

            {job.apply_method === "EXTERNAL_LINK" && job.apply_url ? (
              <a
                href={job.apply_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-md bg-accent px-4 py-2.5 text-center text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                Apply now
                <ExternalLinkIcon className="h-3.5 w-3.5" />
              </a>
            ) : job.apply_email ? (
              <a
                href={`mailto:${job.apply_email}`}
                className="flex items-center justify-center gap-1.5 rounded-md bg-accent px-4 py-2.5 text-center text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                <MailIcon className="h-3.5 w-3.5" />
                Email to apply
              </a>
            ) : null}

            {job.apply_method === "EMAIL" && job.apply_email && (
              <p className="text-center text-xs text-muted">{job.apply_email}</p>
            )}

            <SaveJobButton jobId={job.id} initialSaved={job.is_saved} isLoggedIn={!!session} variant="button" />

            <div className="flex flex-col gap-2 border-t border-border pt-4 text-sm text-foreground">
              {salary && (
                <div className="flex items-center gap-2 font-semibold">
                  <BriefcaseIcon className="h-4 w-4 shrink-0 text-accent" />
                  {salary}
                </div>
              )}
              <div className="flex items-center gap-2">
                <BriefcaseIcon className="h-4 w-4 shrink-0 text-accent" />
                {formatEmploymentType(job.employment_type)}
              </div>
              {job.location && (
                <div className="flex items-center gap-2">
                  <MapPinIcon className="h-4 w-4 shrink-0 text-accent" />
                  {job.location}
                </div>
              )}
              <div className="flex items-center gap-2">
                <BuildingIcon className="h-4 w-4 shrink-0 text-accent" />
                {job.company_name}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
