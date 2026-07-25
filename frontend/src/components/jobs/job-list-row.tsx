import Link from "next/link";

import { Job } from "@/lib/types";
import { formatEmploymentType, formatExperienceRange, formatRelativeDate, formatSalaryRange } from "@/lib/format";
import { SaveJobButton } from "@/components/jobs/save-job-button";
import { ClockIcon, MapPinIcon } from "@/components/ui/icons";

const WORK_MODE_STYLES: Record<Job["work_mode"], string> = {
  REMOTE: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  HYBRID: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  ONSITE: "bg-background text-muted",
};

export function JobListRow({ job, isLoggedIn }: { job: Job; isLoggedIn: boolean }) {
  const initial = job.company_name.trim().charAt(0).toUpperCase() || "?";
  const salary = formatSalaryRange(job.salary_min, job.salary_max, job.salary_currency);
  const experience = formatExperienceRange(job.experience_min_years, job.experience_max_years);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm transition-colors hover:border-accent/60 sm:flex-row sm:items-center sm:gap-4">
      {job.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={job.logo_url}
          alt=""
          className="h-12 w-12 shrink-0 rounded-xl border border-border object-contain p-1.5"
        />
      ) : (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-base font-semibold text-accent">
          {initial}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/jobs/${job.slug}`} className="font-semibold text-foreground hover:text-accent">
            {job.title}
          </Link>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${WORK_MODE_STYLES[job.work_mode]}`}>
            {job.work_mode.charAt(0) + job.work_mode.slice(1).toLowerCase()}
          </span>
        </div>
        <p className="text-sm text-muted">{job.company_name}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          {job.location && (
            <span className="flex items-center gap-1">
              <MapPinIcon className="h-3.5 w-3.5" />
              {job.location}
            </span>
          )}
          <span>{formatEmploymentType(job.employment_type)}</span>
          {experience && <span>{experience} exp</span>}
          <span className="flex items-center gap-1">
            <ClockIcon className="h-3.5 w-3.5" />
            Posted {formatRelativeDate(job.created_at)}
          </span>
        </div>
        {job.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {job.tags.slice(0, 5).map((tag) => (
              <span key={tag.id} className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted">
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-2">
        {salary && <span className="text-sm font-semibold text-foreground">{salary}</span>}
        <div className="flex items-center gap-2">
          <SaveJobButton jobId={job.id} initialSaved={job.is_saved} isLoggedIn={isLoggedIn} />
          <Link
            href={`/jobs/${job.slug}`}
            className="rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            View & Apply
          </Link>
        </div>
      </div>
    </div>
  );
}
