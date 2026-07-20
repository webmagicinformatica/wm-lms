import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { CourseCatalogItem } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import { CatalogTabs } from "@/components/catalog-tabs";

export const metadata: Metadata = pageMetadata({
  title: "All Courses",
  description:
    "Browse live, instructor-led courses in Cloud, DevOps, and AI with hands-on labs, real projects, and certificates of completion.",
  path: "/courses",
});
import { CourseCard } from "@/components/course-card";

export default async function CourseCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category_id?: string; q?: string }>;
}) {
  const { category_id: categoryFilter, q: searchQuery } = await searchParams;
  const params = new URLSearchParams();
  if (searchQuery) params.set("q", searchQuery);
  if (categoryFilter) params.set("category_id", categoryFilter);
  const query = params.toString() ? `?${params.toString()}` : "";
  const courses = await apiFetch<CourseCatalogItem[]>(`/api/catalog/courses${query}`);

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-12">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Learn skills that get you hired
          </h1>
          <p className="max-w-2xl text-muted">
            Self-paced courses, live online cohorts, and in-person workshops taught by
            working practitioners.
          </p>
          <Link
            href="/events"
            className="mt-2 w-fit text-sm font-medium text-accent hover:text-accent-hover"
          >
            See upcoming demo lectures &amp; batches &rarr;
          </Link>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
        <CatalogTabs active="courses" />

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
          <ul className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <li key={course.id}>
                <CourseCard course={course} href={`/courses/${course.slug}`} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
