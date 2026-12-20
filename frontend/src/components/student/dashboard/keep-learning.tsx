import Link from "next/link";

import { CourseBanner } from "@/components/course-banner";
import { BookOpenIcon, ChevronRightIcon, LayersIcon } from "@/components/ui/icons";
import { continueHref } from "@/lib/student";
import type { CourseRecommendation, StudentEnrollmentSummary } from "@/lib/types";

import { CARD, FOCUS, ProgressBar, SectionHeader, plural } from "./ui";
import { courseTotals, itemSummary } from "@/lib/course-items";

// Fill the row whatever the count (the API returns up to 4). A single
// suggestion gets a "Browse the catalog" tile beside it.
const REC_COLS: Record<number, string> = { 1: "md:grid-cols-2", 2: "lg:grid-cols-2", 3: "xl:grid-cols-3", 4: "xl:grid-cols-4" };

const ROW = `group flex min-h-16 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-background ${FOCUS}`;

function InProgressRow({ course }: { course: StudentEnrollmentSummary }) {
  return (
    <li>
      <Link href={continueHref(course)} className={ROW}>
        <CourseBanner
          thumbnailUrl={course.thumbnail_url}
          seed={course.slug}
          alt=""
          sizes="80px"
          className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-border sm:w-20"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate text-sm font-semibold text-foreground">{course.title}</span>
          <span className="flex items-center gap-2.5">
            <ProgressBar percent={course.percent} label={`${course.title} progress`} />
            <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">{Math.round(course.percent)}%</span>
          </span>
          <span className="truncate text-xs text-muted">
            {course.next_lesson_title
              ? `${course.percent > 0 ? "Next" : "Start"}: ${course.next_lesson_title}`
              : course.percent >= 100
                ? "Course complete"
                : "Lessons done · finish the labs and quizzes"}
          </span>
        </span>
        <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

function RecommendationRow({ rec }: { rec: CourseRecommendation }) {
  return (
    <li>
      <Link href={`/courses/${rec.slug}`} className={ROW}>
        <CourseBanner
          thumbnailUrl={rec.thumbnail_url}
          seed={rec.slug}
          alt=""
          sizes="80px"
          className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-border sm:w-20"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-xs font-medium text-muted">{rec.reason}</span>
          <span className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">{rec.title}</span>
          <span className="truncate text-xs text-muted">
            {itemSummary(courseTotals(rec)) || plural(rec.lesson_count, "lesson")}
            {rec.category_name ? ` · ${rec.category_name}` : ""}
          </span>
        </span>
        <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

function RecommendationCard({ rec, wide }: { rec: CourseRecommendation; wide: boolean }) {
  // With only one or two suggestions, a side-by-side card fills the row
  // better than a tall cover.
  return (
    <li className="min-w-0">
      <Link
        href={`/courses/${rec.slug}`}
        className={`${CARD} group flex h-full overflow-hidden transition-colors hover:border-accent/70 ${wide ? "flex-col sm:flex-row" : "flex-col"} ${FOCUS}`}
      >
        <CourseBanner
          thumbnailUrl={rec.thumbnail_url}
          seed={rec.slug}
          alt=""
          sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 100vw"
          className={`relative h-28 w-full shrink-0 ${wide ? "sm:h-auto sm:min-h-28 sm:w-44" : ""}`}
        />
        <span className="flex flex-1 flex-col gap-1 p-4">
          <span className="text-xs font-medium text-muted">{rec.reason}</span>
          <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-foreground">{rec.title}</span>
          <span className="mt-auto pt-1 text-xs text-muted">
            {itemSummary(courseTotals(rec)) || plural(rec.lesson_count, "lesson")}
            {rec.category_name ? ` · ${rec.category_name}` : ""}
          </span>
        </span>
      </Link>
    </li>
  );
}

function BrowseTile() {
  return (
    <li className="min-w-0">
      <Link
        href="/courses"
        className={`group flex h-full min-h-28 items-center gap-3 rounded-2xl border border-dashed border-border p-4 text-sm transition-colors hover:border-accent/70 ${FOCUS}`}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-background text-muted ring-1 ring-border">
          <LayersIcon className="h-5 w-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-semibold text-foreground">Browse the catalog</span>
          <span className="text-xs text-muted">Self-paced courses with hands-on labs and certificates.</span>
        </span>
        <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

/**
 * In-progress courses (other than the one in the hero) beside recommended
 * courses. With nothing else in progress, recommendations get the full width.
 */
export function KeepLearning({
  inProgress,
  recommendations,
  allCompleted,
}: {
  inProgress: StudentEnrollmentSummary[];
  recommendations: CourseRecommendation[] | null;
  allCompleted: boolean;
}) {
  const recs = recommendations ?? [];
  if (inProgress.length === 0) {
    if (recs.length === 0) {
      return (
        <p className={`${CARD} flex items-center gap-2 p-4 text-sm text-muted`}>
          <BookOpenIcon className="h-4 w-4 shrink-0" />
          <span>
            <Link href="/courses" className={`rounded-sm font-semibold text-foreground underline decoration-accent decoration-2 underline-offset-4 ${FOCUS}`}>
              Browse courses
            </Link>{" "}
            to find your {allCompleted ? "next" : "first"} one.
          </span>
        </p>
      );
    }
    return (
      <section aria-labelledby="recs-heading" className="flex flex-col gap-3">
        <SectionHeader id="recs-heading" title="Recommended for you" href="/courses" linkLabel="Browse catalog" />
        <ul className={`grid grid-cols-1 gap-4 ${recs.length > 2 ? "min-[520px]:grid-cols-2" : ""} ${REC_COLS[Math.min(recs.length, 4)]}`}>
          {recs.map((rec) => (
            <RecommendationCard key={rec.course_id} rec={rec} wide={recs.length <= 2} />
          ))}
          {recs.length === 1 && <BrowseTile />}
        </ul>
      </section>
    );
  }

  return (
    <div className={`grid gap-4 ${recs.length > 0 ? "lg:grid-cols-2" : ""}`}>
      <section aria-labelledby="in-progress-heading" className={`${CARD} flex min-w-0 flex-col gap-2 p-4 sm:p-5`}>
        <div className="px-2">
          <SectionHeader id="in-progress-heading" title="Also in progress" href="/student/my-courses" linkLabel="My courses" />
        </div>
        <ul className="flex flex-col">
          {inProgress.slice(0, 4).map((course) => (
            <InProgressRow key={course.enrollment_id} course={course} />
          ))}
        </ul>
      </section>
      {recs.length > 0 && (
        <section aria-labelledby="recs-heading" className={`${CARD} flex min-w-0 flex-col gap-2 p-4 sm:p-5`}>
          <div className="px-2">
            <SectionHeader id="recs-heading" title="Recommended for you" href="/courses" linkLabel="Catalog" />
          </div>
          <ul className="flex flex-col">
            {recs.slice(0, 4).map((rec) => (
              <RecommendationRow key={rec.course_id} rec={rec} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
