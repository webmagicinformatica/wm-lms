import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Course, FeaturedCourseItem } from "@/lib/types";
import { CuratedListItems } from "@/components/admin/curated-list-items";
import { AdminPageTabs, SITE_CONTENT_TABS } from "@/components/admin/admin-page-tabs";
import {
  addFeaturedCourseAction,
  moveFeaturedCourseAction,
  removeFeaturedCourseAction,
} from "@/app/admin/homepage/actions";

export default async function AdminHomepagePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;

  const [items, courses] = await Promise.all([
    apiFetch<FeaturedCourseItem[]>("/api/admin/featured-courses"),
    apiFetch<Course[]>("/api/courses"),
  ]);

  const featuredCourseIds = new Set(items.map((item) => item.course_id));
  const availableCourses = courses.filter((course) => !featuredCourseIds.has(course.id));

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-8">
      <AdminPageTabs tabs={SITE_CONTENT_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Homepage</h1>
        <p className="mt-1 text-sm text-muted">
          Pick which courses appear in the homepage&rsquo;s Featured Courses section, and in what
          order. All published Classrooms are shown on the homepage automatically.
        </p>
      </div>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}

      <CuratedListItems
        entityId=""
        items={items}
        availableCourses={availableCourses}
        moveItemAction={moveFeaturedCourseAction}
        removeItemAction={removeFeaturedCourseAction}
        addItemAction={addFeaturedCourseAction}
      />
    </main>
  );
}
