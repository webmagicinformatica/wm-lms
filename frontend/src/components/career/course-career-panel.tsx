import Link from "next/link";

import type { CourseCareer } from "@/lib/career";
import { JobMatchCard } from "@/components/career/job-match-card";

/** Lesson page "Careers" tab: open roles that use what this course teaches. */
export function CourseCareerPanel({ career }: { career: CourseCareer }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        {career.job_count} open role{career.job_count === 1 ? "" : "s"} use the skills in this course. Finishing it adds
        them to your verified skills.
      </p>
      {career.premium ? (
        <>
          <ul className="flex flex-col gap-3">
            {career.jobs.map((m) => (
              <li key={m.job_id}>
                <JobMatchCard match={m} />
              </li>
            ))}
          </ul>
          <Link href="/student/career" className="text-sm font-semibold text-accent hover:text-accent-hover">
            All your job matches →
          </Link>
        </>
      ) : (
        <Link
          href="/premium"
          className="w-fit rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
        >
          See these jobs and your match with Premium
        </Link>
      )}
    </div>
  );
}
