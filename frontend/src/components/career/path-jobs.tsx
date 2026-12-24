import "server-only";

import Link from "next/link";

import type { PathJobs } from "@/lib/career";
import { publicFetch } from "@/lib/public-fetch";
import { BriefcaseIcon, BuildingIcon, MapPinIcon } from "@/components/ui/icons";
import { BTN_PRIMARY, CARD, SECTION } from "@/components/learning-path/page-ui";
import { NEUTRAL_CHIP } from "@/components/learning-path/path-helpers";

const WORK_MODE: Record<string, string> = { REMOTE: "Remote", HYBRID: "Hybrid", ONSITE: "On-site" };

/**
 * GET /api/catalog/{learning-paths|certifications}/{slug}/jobs (PATH-08/09).
 * The same for every visitor, so it's the cached public read. Any failure
 * (API down, an older backend without the endpoint) renders no section.
 */
export async function getPathJobs(kind: "learning-paths" | "certifications", slug: string): Promise<PathJobs | null> {
  try {
    return await publicFetch<PathJobs>(`/api/catalog/${kind}/${encodeURIComponent(slug)}/jobs`);
  } catch {
    return null;
  }
}

/** True when the section has anything to show (the page's "Jobs" tab follows this). */
export function hasPathJobs(data: PathJobs | null): data is PathJobs {
  return Boolean(data && (data.roles.length > 0 || data.job_count > 0));
}

/**
 * "Jobs this path prepares you for": the roles a learning path or
 * certification leads to (admin-written), and the open jobs on our board
 * that match it (by title keyword or two shared skills). No apply links or
 * job pages here; the button goes to the job board. `premiumNote` is the
 * one-line Premium upsell, only when the page shows no other.
 */
export function PathJobsSection({
  data,
  heading,
  noun,
  premiumNote,
  className = "",
}: {
  data: PathJobs | null;
  heading: string;
  noun: string;
  premiumNote: boolean;
  className?: string;
}) {
  if (!hasPathJobs(data)) return null;
  const { roles, job_count: jobCount, jobs, companies } = data;

  return (
    <section id="jobs" aria-labelledby="jobs-h" className={`${SECTION} gap-3 sm:gap-4 ${className}`}>
      <div className="flex flex-col gap-1">
        <h2 id="jobs-h" className="text-xl font-bold text-foreground sm:text-2xl">
          {heading}
        </h2>
        {roles.length > 0 && (
          <p className="text-sm text-muted sm:text-[15px]">
            The roles people move into after this {noun}, and what each one does day to day.
          </p>
        )}
      </div>

      {roles.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
          {roles.map((role, i) => (
            <li key={`${role.title}-${i}`} className={`${CARD} flex min-w-0 items-start gap-3 p-[18px]`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-amber-700 dark:text-accent">
                <BriefcaseIcon className="h-5 w-5" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <strong className="text-[15px] leading-[1.35] text-foreground">{role.title}</strong>
                {role.summary && <span className="text-sm leading-[1.5] text-muted">{role.summary}</span>}
                {role.experience && (
                  <span className={`w-fit max-w-full truncate rounded-full px-2.5 py-0.5 text-xs font-semibold ${NEUTRAL_CHIP}`}>
                    {role.experience}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {jobCount > 0 && (
        <div className={`${CARD} flex min-w-0 flex-col gap-4 p-[18px] sm:p-[22px]`}>
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-600/10 text-green-700 dark:bg-[#86efac]/15 dark:text-[#86efac]">
              <BriefcaseIcon className="h-5 w-5" />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <strong className="text-base leading-snug text-foreground">
                {jobCount} open {jobCount === 1 ? "job" : "jobs"} on our job board {jobCount === 1 ? "matches" : "match"} this {noun}
              </strong>
              <span className="text-[13px] text-muted">Matched by job title or by at least two of the skills it teaches.</span>
            </div>
          </div>

          {jobs.length > 0 && (
            <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border">
              {jobs.map((job, i) => {
                const where = [job.location, WORK_MODE[job.work_mode] ?? job.work_mode].filter(Boolean).join(" · ");
                return (
                  <li
                    key={`${job.title}-${job.company_name}-${i}`}
                    className="flex min-w-0 flex-col gap-0.5 bg-background px-4 py-3 sm:flex-row sm:items-center sm:gap-3"
                  >
                    <span className="min-w-0 line-clamp-2 text-sm font-semibold text-foreground sm:flex-1 sm:truncate">{job.title}</span>
                    <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-muted sm:shrink-0 sm:justify-end">
                      <span className="flex min-w-0 items-center gap-1">
                        <BuildingIcon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{job.company_name}</span>
                      </span>
                      {where && (
                        <span className="flex min-w-0 items-center gap-1">
                          <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{where}</span>
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {companies.length > 0 && (
            <p className="text-sm leading-[1.55] text-muted">
              <strong className="font-semibold text-foreground">Hiring now:</strong> {companies.join(", ")}
            </p>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link href="/jobs" className={`${BTN_PRIMARY} min-h-11 px-5 text-sm`}>
              See matching jobs
            </Link>
            {premiumNote && (
              <span className="text-[13px] leading-normal text-muted">
                <Link href="/premium?from=path-jobs" className="font-semibold text-accent hover:text-accent-hover">
                  Premium
                </Link>{" "}
                shows your match score for each job and how to apply.
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
