import type { Metadata } from "next";
import Link from "next/link";

import { visitorFetch } from "@/lib/public-fetch";
import { CourseCatalogListResponse } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import { CatalogTabs } from "@/components/catalog-tabs";
import { CourseCard } from "@/components/course-card";
import { Pagination } from "@/components/admin/pagination";
import { getSiteFeatures, requireCoursesVisible } from "@/lib/site-features";
import { TerminalIcon } from "@/components/ui/icons";

export const metadata: Metadata = pageMetadata({
  title: "All Courses",
  description:
    "Browse expert-led courses in Cloud, DevOps, and AI with hands-on labs, real projects, and certificates of completion.",
  path: "/courses",
});

export default async function CourseCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category_id?: string; q?: string; page?: string; practice_labs?: string }>;
}) {
  await requireCoursesVisible(); // P6-22
  const { category_id: categoryFilter, q: searchQuery, page: pageParam, practice_labs } = await searchParams;
  const practiceOnly = practice_labs === "1";
  const live = (await getSiteFeatures()).live_training_enabled;
  const page = Math.max(1, Number(pageParam) || 1);
  const params = new URLSearchParams();
  if (searchQuery) params.set("q", searchQuery);
  if (categoryFilter) params.set("category_id", categoryFilter);
  if (practiceOnly) params.set("practice_labs", "true");
  params.set("page", String(page));
  const query = `?${params.toString()}`;
  const {
    items: courses,
    total,
    page_size: pageSize,
    practice_lab_course_count: practiceCourses = 0,
  } = await visitorFetch<CourseCatalogListResponse>(
    // Signed in: sent with the session, so an admin still sees the catalog while it's hidden (P6-22).
    `/api/catalog/courses${query}`,
  );

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-7 sm:py-12">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Learn skills that get you hired
          </h1>
          <p className="max-w-2xl text-muted">
            {live
              ? "Self-paced courses, live online cohorts, and in-person workshops taught by working practitioners."
              : "Self-paced online courses taught by working practitioners. Learn anytime, from anywhere."}
          </p>
          {live && (
            <Link
              href="/events"
              className="mt-2 w-fit text-sm font-medium text-accent hover:text-accent-hover"
            >
              See upcoming demo lectures &amp; batches &rarr;
            </Link>
          )}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
        <CatalogTabs active="courses" />

        {(practiceCourses > 0 || practiceOnly) && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href={practiceOnly ? "/courses" : "/courses?practice_labs=1"}
              aria-pressed={practiceOnly}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition-colors ${
                practiceOnly
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-border bg-surface text-foreground hover:border-accent"
              }`}
            >
              <TerminalIcon className="h-4 w-4" />
              With in-browser practice labs
              {practiceOnly ? <span aria-hidden="true">&times;</span> : <span className="text-muted">({practiceCourses})</span>}
            </Link>
            <span className="text-xs text-muted">Practise in a realistic terminal on the page. Nothing to install.</span>
          </div>
        )}

        {searchQuery && (
          <div className="flex items-center gap-2 text-sm text-muted">
            Showing results for &ldquo;{searchQuery}&rdquo;
            <Link href="/courses" className="font-medium text-accent hover:underline">
              Clear search &times;
            </Link>
          </div>
        )}

        {categoryFilter && (
          <div className="flex items-center gap-2 text-sm text-muted">
            Filtered by category
            <Link href="/courses" className="font-medium text-accent hover:underline">
              Clear filter &times;
            </Link>
          </div>
        )}

        {courses.length === 0 ? (
          <p className="text-sm text-muted">No courses available yet.</p>
        ) : (
          <>
            <ul className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <li key={course.id}>
                  <CourseCard course={course} href={`/courses/${course.slug}`} />
                </li>
              ))}
            </ul>
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              basePath="/courses"
              searchParams={{ q: searchQuery, category_id: categoryFilter, practice_labs: practiceOnly ? "1" : undefined }}
            />
          </>
        )}
      </div>
    </main>
  );
}
