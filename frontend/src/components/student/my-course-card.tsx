import Link from "next/link";

import { Certificate, StudentEnrollmentSummary } from "@/lib/types";
import { formatDuration, formatRelativeDate } from "@/lib/format";
import { CourseBanner } from "@/components/course-banner";
import { CheckCircleIcon, ClockIcon, DownloadIcon, SparkleIcon } from "@/components/ui/icons";
import { countWord, progressSummary, summaryCounts } from "@/lib/course-items";

const ctaBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

/** A card on the student's My Courses grid: banner, status pill (last
 * studied / completed), lessons + duration, progress bar and one primary
 * action -- Resume / Start for a course in progress, Download certificate
 * for a completed one. */
export function MyCourseCard({
  enrollment,
  completed,
  certificate,
}: {
  enrollment: StudentEnrollmentSummary;
  completed: boolean;
  certificate: Certificate | undefined;
}) {
  const percent = Math.min(100, Math.round(enrollment.percent));
  const duration = formatDuration(enrollment.total_duration_seconds);
  const courseHref = `/courses/${enrollment.slug}`;
  const titleId = `my-course-${enrollment.enrollment_id}`;

  let status: string;
  if (enrollment.coming_soon) {
    status = "Coming soon · yours when it opens";
  } else if (completed) {
    status = certificate ? "Completed · certificate ready" : "Completed";
  } else if (enrollment.last_activity_at) {
    status = `Last lesson completed ${formatRelativeDate(enrollment.last_activity_at).toLowerCase()}`;
  } else {
    status = "Not started yet";
  }

  return (
    <article
      aria-labelledby={titleId}
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
    >
      <Link href={courseHref} tabIndex={-1} aria-hidden="true" className="relative block h-32 w-full shrink-0">
        <CourseBanner
          thumbnailUrl={enrollment.thumbnail_url}
          seed={enrollment.course_id}
          className="absolute inset-0 h-full w-full"
          sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-foreground ${
              completed ? "bg-success/15" : "bg-background"
            }`}
          >
            {completed && <CheckCircleIcon className="h-3.5 w-3.5 text-success" />}
            {status}
          </span>
          {enrollment.via_premium && (
            <span
              title="Included in Premium: open while your Premium is active"
              className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent"
            >
              <SparkleIcon className="h-3.5 w-3.5" />
              Premium
            </span>
          )}
        </div>

        <h2 id={titleId} className="text-base font-semibold leading-snug">
          <Link href={courseHref} className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
            {enrollment.title}
          </Link>
        </h2>

        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <span>
            {/* Lessons, labs and quizzes (P10-26). */}
            {(() => {
              const { done, total } = summaryCounts(enrollment);
              return progressSummary(done, total) || countWord(0, "lesson");
            })()}
          </span>
          {duration && (
            <span className="flex items-center gap-1">
              <ClockIcon className="h-3.5 w-3.5"/>
              {duration}
            </span>
          )}
        </p>

        <div className="mt-auto flex items-center gap-3">
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label={`${enrollment.title} progress`}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-border"
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
          </div>
          <span className="w-10 shrink-0 text-right text-xs font-semibold text-foreground">{percent}%</span>
        </div>

        {completed ? (
          certificate ? (
            <a
              href={certificate.download_url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${ctaBase} bg-accent text-accent-foreground hover:bg-accent-hover`}
            >
              <DownloadIcon className="h-4 w-4" />
              Download certificate
              <span className="sr-only">for {enrollment.title} (opens in a new tab)</span>
            </a>
          ) : (
            <Link href="/student/certificates" className={`${ctaBase} border border-border hover:bg-background`}>
              View certificates
            </Link>
          )
        ) : (
          <Link href={courseHref} className={`${ctaBase} border border-border hover:bg-background`}>
            {enrollment.coming_soon ? "See what's planned" : enrollment.completed_count > 0 ? "Resume" : "Start course"}
            <span className="sr-only">: {enrollment.title}</span>
          </Link>
        )}
      </div>
    </article>
  );
}
