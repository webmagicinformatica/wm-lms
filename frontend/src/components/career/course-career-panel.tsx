import Link from "next/link";

import type { CourseCareer, PublicCourseCareer } from "@/lib/career";
import { AddSkillsToCv } from "@/components/career/add-skills-to-cv";
import { JobMatchCard } from "@/components/career/job-match-card";
import { UpgradeNudge } from "@/components/premium/upgrade-nudge";
import { BriefcaseIcon } from "@/components/ui/icons";

const MODE: Record<string, string> = { REMOTE: "Remote", HYBRID: "Hybrid", ONSITE: "On-site" };

/**
 * Lesson page "Jobs" tab. Leads with what the learner gets out of the course
 * (the jobs it makes them eligible for, from GET /api/catalog/courses/{slug}/career,
 * which carries no apply links), then Premium's part: match scores and adding
 * the course's skills to the CV. The member-only endpoint 404s while Premium
 * is off, so a non-Premium `career` here means "upsell" (admins count as Premium).
 *
 * `showCta` false drops the free branch's upgrade link when another prompt is
 * already on the page: at most one per page.
 */
export function CourseCareerPanel({
  career,
  overview,
  courseTitle,
  showCta = true,
}: {
  career: CourseCareer;
  overview: PublicCourseCareer | null;
  courseTitle: string;
  showCta?: boolean;
}) {
  const jobCount = overview?.job_count ?? career.job_count;
  // Premium members get the same jobs with their match score below, so the
  // plain role list is only for learners without Premium.
  const roles = career.premium && career.jobs.length > 0 ? [] : overview?.jobs ?? [];
  const skills = overview?.skills ?? [];

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-surface to-surface p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
            <BriefcaseIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-snug text-foreground">
              {jobCount > 0
                ? `Finishing ${courseTitle} makes you eligible for these jobs`
                : `What ${courseTitle} prepares you for`}
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              {jobCount > 0
                ? `${jobCount} open ${jobCount === 1 ? "role uses" : "roles use"} the skills you learn here, right now. Finishing the course adds them to your verified skills.`
                : "Finishing the course adds these skills to your verified skills, and we match you to jobs that need them as they're posted."}
            </p>
          </div>
        </div>

        {roles.length > 0 && (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {roles.map((r, i) => (
              <li key={`${r.title}-${i}`} className="rounded-xl border border-border bg-background p-3">
                <p className="font-semibold leading-snug text-foreground">{r.title}</p>
                <p className="text-sm text-muted">
                  {r.company_name}
                  {(r.location || MODE[r.work_mode]) && ` · ${r.location || MODE[r.work_mode]}`}
                </p>
              </li>
            ))}
          </ul>
        )}

        {skills.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Skills you&apos;ll earn</p>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <span key={s} className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {career.premium ? (
        <>
          <AddSkillsToCv courseId={career.course_id} />
          {career.jobs.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="font-semibold text-foreground">Your match for each job</h3>
              <ul className="flex flex-col gap-3">
                {career.jobs.map((m) => (
                  <li key={m.job_id}>
                    <JobMatchCard match={m} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link href="/student/career" className="text-sm font-semibold text-accent hover:text-accent-hover">
            All your job matches →
          </Link>
        </>
      ) : showCta ? (
        <UpgradeNudge
          title="See your match score for each job and apply"
          perks={[
            "Your match score and the gaps to close for every job",
            "Add this course's skills to your CV in one click",
            "CV check, cover letter and a mock interview for each job",
          ]}
          from="lesson-jobs"
        />
      ) : (
        <p className="text-sm text-muted">Premium shows your match score for each job and adds these skills to your CV in one click.</p>
      )}
    </div>
  );
}
