import Link from "next/link";

import type { CourseCareer } from "@/lib/career";
import { AddSkillsToCv } from "@/components/career/add-skills-to-cv";
import { JobMatchCard } from "@/components/career/job-match-card";
import { UpgradeNudge } from "@/components/premium/upgrade-nudge";

/**
 * Lesson page "Careers" tab: open roles that use what this course teaches,
 * and (Premium) adding the course's skills to the CV. The endpoint 404s while
 * Premium is off, so a non-Premium `career` here means "upsell" (admins
 * always count as Premium).
 */
export function CourseCareerPanel({ career }: { career: CourseCareer }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {career.job_count} open role{career.job_count === 1 ? "" : "s"} use the skills in this course. Finishing it adds
        them to your verified skills.
      </p>
      {career.premium ? (
        <>
          <AddSkillsToCv courseId={career.course_id} />
          {career.jobs.length > 0 && (
            <ul className="flex flex-col gap-3">
              {career.jobs.map((m) => (
                <li key={m.job_id}>
                  <JobMatchCard match={m} />
                </li>
              ))}
            </ul>
          )}
          <Link href="/student/career" className="text-sm font-semibold text-accent hover:text-accent-hover">
            All your job matches →
          </Link>
        </>
      ) : (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-4">
          <UpgradeNudge
            variant="inline"
            title="Add these skills to your CV with Premium"
            from="lesson-cv"
          />
          <p className="text-sm text-muted">Premium also shows these jobs and your match score for each.</p>
        </div>
      )}
    </div>
  );
}
