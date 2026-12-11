import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { CourseCatalogListResponse } from "@/lib/types";
import { BookOpenIcon, ChevronRightIcon, SparkleIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";
import { effectivePrice, getSiteFeatures } from "@/lib/site-features";

/** Sidebar cross-sell on the Jobs pages: recommends courses (optionally
 * biased by a job's category, e.g. "Cloud", "DevOps") instead of generic
 * "why work with us" marketing copy -- the real value this platform offers
 * a job-seeker is the course catalog itself. */
export async function RelatedCourses({
  categoryId,
  title = "Boost your chances",
}: {
  categoryId?: string | null;
  title?: string;
}) {
  const features = await getSiteFeatures();
  if (!features.courses_visible) return null; // P6-22
  const params = new URLSearchParams({ page_size: "3" });
  if (categoryId) params.set("category_id", categoryId);
  const { items: courses } = await apiFetch<CourseCatalogListResponse>(
    `/api/catalog/courses?${params.toString()}`,
  );

  if (courses.length === 0) return null;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
          <SparkleIcon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
          <p className="text-xs text-muted">Courses that match roles like this</p>
        </div>
      </div>

      <ul className="flex flex-col divide-y divide-border">
        {courses.map((course) => (
          <li key={course.id} className="py-3 first:pt-0 last:pb-0">
            <Link
              href={`/courses/${course.slug}`}
              className="group flex items-start gap-3 hover:text-accent"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <BookOpenIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium text-foreground group-hover:text-accent">
                  {course.title}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {effectivePrice(course.price, features) === 0
                    ? "Free"
                    : features.subscriptions_enabled && course.included_in_subscription
                      ? "Included with subscription"
                      : Number(course.price) === 0
                      ? "Free"
                      : formatMoney(course.price, course.currency)}
                </p>
              </div>
              <ChevronRightIcon className="mt-1 h-3.5 w-3.5 shrink-0 text-muted group-hover:text-accent" />
            </Link>
          </li>
        ))}
      </ul>

      <Link
        href="/courses"
        className="flex items-center justify-center gap-1 rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-background"
      >
        Browse all courses
        <ChevronRightIcon className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
