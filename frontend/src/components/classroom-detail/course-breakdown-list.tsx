import Link from "next/link";

import { CourseBanner } from "@/components/course-banner";
import { ToolBadges } from "@/components/ui/tool-badges";
import { ChevronDownIcon, ClockIcon, LayersIcon, RouteIcon } from "@/components/ui/icons";
import { formatDuration } from "@/lib/format";
import { CourseCatalogItem } from "@/lib/types";

export function CourseBreakdownList({ courses }: { courses: CourseCatalogItem[] }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
        <RouteIcon className="h-5 w-5 text-accent" />
        Learning path
      </h2>
      {courses.length === 0 ? (
        <p className="text-sm text-muted">No published courses in this classroom yet.</p>
      ) : (
        <ol className="relative flex flex-col gap-3">
          <div
            aria-hidden
            className="absolute bottom-6 left-[23px] top-6 w-px bg-border sm:left-[27px]"
          />
          {courses.map((course, index) => {
            const duration = formatDuration(course.total_duration_seconds);
            return (
              <li key={course.id} className="relative">
                <details className="group rounded-xl border border-border bg-surface transition-all open:shadow-lg hover:border-accent/60">
                  <summary className="flex cursor-pointer list-none items-center gap-4 p-4 marker:content-none">
                    <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-accent bg-surface text-sm font-semibold text-accent sm:h-10 sm:w-10">
                      {index + 1}
                    </span>
                    <CourseBanner
                      thumbnailUrl={course.thumbnail_url}
                      alt={course.title}
                      className="h-14 w-20 shrink-0 rounded-md"
                    />
                    <div className="flex flex-1 flex-col gap-1">
                      <span className="font-semibold text-foreground group-open:text-accent">
                        {course.title}
                      </span>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                        <span className="flex items-center gap-1">
                          <LayersIcon className="h-3.5 w-3.5" />
                          {course.lesson_count} {course.lesson_count === 1 ? "lesson" : "lessons"}
                        </span>
                        {duration && (
                          <span className="flex items-center gap-1">
                            <ClockIcon className="h-3.5 w-3.5" />
                            {duration}
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>

                  <div className="flex flex-col gap-3 border-t border-border px-4 pb-4 pt-3 sm:pl-[92px]">
                    {course.description && (
                      <div
                        className="prose prose-sm max-w-none text-sm text-muted dark:prose-invert"
                        dangerouslySetInnerHTML={{ __html: course.description }}
                      />
                    )}
                    {course.certs.length > 0 && <ToolBadges tools={course.certs} />}
                    <Link
                      href={`/courses/${course.slug}`}
                      className="self-start text-sm font-medium text-accent hover:underline"
                    >
                      Go to course page →
                    </Link>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
