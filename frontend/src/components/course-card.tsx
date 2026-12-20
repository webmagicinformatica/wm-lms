import Link from "next/link";

import { CourseCatalogItem, EnrollmentProgress } from "@/lib/types";
import { clampPercent, formatDuration } from "@/lib/format";
import { countWord, courseTotals, itemSummary, progressSummary } from "@/lib/course-items";
import { CourseBanner } from "@/components/course-banner";
import { CategoryBadge } from "@/components/ui/category-badge";
import { ToolIconRow } from "@/components/ui/tool-icon-row";
import { ChevronRightIcon, ClockIcon, LayersIcon, SparkleIcon, StarIcon, TerminalIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";
import { effectivePrice, getSiteFeatures } from "@/lib/site-features";
import { getHomepageSettings } from "@/lib/homepage-settings";
import { BrandMark } from "@/components/brand/instructor-card";

/** Shared course card used on the catalog browse page and the student's "my
 * courses" page. Mirrors the requested layout (hero banner with overlaid
 * title, meta pills, rating, progress, instructor/lessons footer + CTA
 * button) but only surfaces fields backed by real data -- no bestseller
 * ribbon, wishlist heart, or level pill, since nothing in the data model
 * backs those. The banner's price/subscription badges take the visual slots
 * the mockup used for a wishlist heart, since those are real equivalents. */
export async function CourseCard({
  course,
  href,
  progress,
}: {
  course: CourseCatalogItem;
  href: string;
  progress?: EnrollmentProgress;
}) {
  const duration = formatDuration(course.total_duration_seconds);
  const [features, trust] = await Promise.all([getSiteFeatures(), getHomepageSettings()]);
  const isFree = effectivePrice(course.price, features) === 0;

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-all hover:-translate-y-1 hover:border-accent/60 hover:shadow-xl"
    >
      <div className="relative h-32 w-full shrink-0 overflow-hidden sm:h-44">
        <CourseBanner thumbnailUrl={course.thumbnail_url} alt={course.title} seed={course.id} className="absolute inset-0 h-full w-full" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

        <div className="relative flex h-full flex-col justify-between p-4">
          <div className="flex items-start justify-between gap-2">
            {features.subscriptions_enabled && course.included_in_subscription && !isFree && !course.coming_soon ? (
              <span
                title="Also unlocked by any subscription plan"
                className="flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground shadow-sm"
              >
                <SparkleIcon className="h-3 w-3" />
                In subscription
              </span>
            ) : (
              <span />
            )}
            {course.coming_soon ? (
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-sky-700 shadow-sm">
                Coming soon
              </span>
            ) : (
              !progress && (
                <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-900 shadow-sm">
                  {isFree ? "Free" : formatMoney(course.price, course.currency)}
                </span>
              )
            )}
          </div>

          <h2 className="line-clamp-2 text-lg font-extrabold leading-snug text-white drop-shadow-sm">
            {course.title}
          </h2>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <CategoryBadge category={course.category} />
          {course.rating_count > 0 && (
            <div className="flex shrink-0 items-center gap-1 text-xs">
              <StarIcon className="h-3.5 w-3.5 text-accent" />
              <span className="font-semibold text-foreground">{course.average_rating?.toFixed(1)}</span>
              <span className="text-muted">({course.rating_count})</span>
            </div>
          )}
        </div>

        {course.description && (
          <div
            className="prose prose-sm line-clamp-2 max-w-none text-sm text-muted"
            dangerouslySetInnerHTML={{ __html: course.description }}
          />
        )}

        <ToolIconRow tools={[...course.tools, ...course.certs]} />

        {!course.coming_soon && (course.practice_lab_count ?? 0) > 0 && (
          <span className="flex w-fit items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">
            <TerminalIcon className="h-3.5 w-3.5" />
            {course.practice_lab_count} practice lab{course.practice_lab_count === 1 ? "" : "s"} · in your browser
          </span>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Lessons, labs and quizzes (P10-26): labs and quizzes take real time too. */}
          <span className="flex w-fit items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-xs font-medium text-muted">
            <LayersIcon className="h-3.5 w-3.5 shrink-0" />
            {itemSummary(courseTotals(course)) || countWord(0, "lesson")}
          </span>
          {duration && (
            <span className="flex w-fit items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-xs font-medium text-muted">
              <ClockIcon className="h-3.5 w-3.5" />
              {duration}
            </span>
          )}
        </div>

        {progress && (
          <div className="flex flex-col gap-1.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width]"
                style={{ width: `${clampPercent(progress.percent)}%` }}
              />
            </div>
            <div className="flex flex-col gap-0.5 text-xs">
              <span className="font-semibold text-emerald-600">{clampPercent(progress.percent)}% Complete</span>
              <span className="text-muted">
                {progressSummary(
                  {
                    lessons: progress.completed_lessons,
                    labs: progress.completed_labs ?? 0,
                    quizzes: progress.completed_quizzes ?? 0,
                  },
                  courseTotals(course),
                )}
              </span>
            </div>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
          {/* Phones: with progress shown, the full-width "Continue" button
              is the useful part; the instructor name would only truncate. */}
          <div className={`min-w-0 items-center gap-2 ${progress ? "hidden sm:flex" : "flex"}`}>
            <BrandMark settings={trust} size="sm" />
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted">Instructor</span>
              <span className="truncate text-sm font-semibold text-foreground">{trust.instructor_name}</span>
            </div>
          </div>

          <span className={`flex shrink-0 items-center justify-center gap-1 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold ${progress ? "max-sm:flex-1" : ""} text-accent-foreground transition-colors group-hover:bg-accent-hover`}>
            {progress ? "Continue Learning" : "View Course"}
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
