import Link from "next/link";

import type { PublicCourseCareer } from "@/lib/career";
import { BriefcaseIcon, LockIcon, MapPinIcon, SparkleIcon } from "@/components/ui/icons";

const WORK_MODE: Record<string, string> = { REMOTE: "Remote", HYBRID: "Hybrid", ONSITE: "On-site" };

/**
 * Course page (Phase 2c): the skills a course teaches and a teaser of open
 * jobs that use them (GET /api/catalog/courses/{slug}/career). Visitors
 * without Premium see the job cards blurred; `showCta` adds the upgrade
 * button on top (off when the page already shows another upgrade prompt).
 */
export function CourseCareerTeaser({
  career,
  locked,
  showCta,
}: {
  career: PublicCourseCareer;
  locked: boolean;
  showCta: boolean;
}) {
  if (career.skills.length === 0 && career.job_count === 0) return null;

  const cards = career.jobs.map((job, i) => {
    const where = [job.location, WORK_MODE[job.work_mode] ?? job.work_mode].filter(Boolean).join(" · ");
    const body = (
      <>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
          <BriefcaseIcon className="h-4 w-4" />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm font-semibold text-foreground">{job.title}</span>
          <span className="truncate text-xs text-muted">{job.company_name}</span>
          {where && (
            <span className="flex min-w-0 items-center gap-1 text-xs text-muted">
              <MapPinIcon className="h-3 w-3 shrink-0" />
              <span className="truncate">{where}</span>
            </span>
          )}
        </span>
      </>
    );
    const cls = "flex min-w-0 items-start gap-3 rounded-xl border border-border bg-background p-3";
    return (
      <li key={`${job.title}-${job.company_name}-${i}`} className="min-w-0">
        {locked ? (
          <div className={cls}>{body}</div>
        ) : (
          <Link href="/student/career" className={`${cls} transition-colors hover:border-accent/60`}>
            {body}
          </Link>
        )}
      </li>
    );
  });

  return (
    <section
      aria-labelledby="course-career-heading"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      {career.skills.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 id="course-career-heading" className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <SparkleIcon className="h-4 w-4 text-accent" />
            Skills you&apos;ll earn
          </h2>
          <ul className="flex flex-wrap gap-1.5">
            {career.skills.map((s) => (
              <li
                key={s}
                className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent"
              >
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {career.job_count > 0 && (
        <div className={`flex flex-col gap-3 ${career.skills.length > 0 ? "border-t border-border pt-4" : ""}`}>
          <div className="flex flex-col gap-0.5">
            <h2
              id={career.skills.length > 0 ? undefined : "course-career-heading"}
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <BriefcaseIcon className="h-4 w-4 text-accent" />
              Jobs this course prepares you for
            </h2>
            <p className="text-sm text-muted">
              {career.job_count} open role{career.job_count === 1 ? "" : "s"} use{career.job_count === 1 ? "s" : ""}{" "}
              these skills
            </p>
          </div>

          {cards.length > 0 &&
            (locked ? (
              <div className={`relative ${showCta ? "min-h-36" : "min-h-20"}`}>
                <ul
                  aria-hidden
                  className="pointer-events-none grid grid-cols-1 gap-2 blur-sm select-none sm:grid-cols-3"
                >
                  {cards}
                </ul>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-surface/60 p-3 text-center">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <LockIcon className="h-4 w-4 shrink-0 text-accent" />
                    {showCta ? "See these jobs and your match score" : "Premium shows these jobs and your match score"}
                  </p>
                  {showCta && (
                    <Link
                      href="/premium?from=course-jobs"
                      className="inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
                    >
                      Get Premium
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">{cards}</ul>
                <Link href="/student/career" className="w-fit text-sm font-semibold text-accent hover:text-accent-hover">
                  All your job matches →
                </Link>
              </>
            ))}
        </div>
      )}
    </section>
  );
}
