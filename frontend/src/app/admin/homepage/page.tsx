import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Course, FeaturedCourseItem } from "@/lib/types";
import type { HomepageSettings } from "@/lib/homepage-settings";
import { CuratedListItems } from "@/components/admin/curated-list-items";
import { HomepageTrustForm } from "@/components/admin/homepage-trust-form";
import { AdminPageTabs, SITE_CONTENT_TABS } from "@/components/admin/admin-page-tabs";
import {
  addFeaturedCourseAction,
  moveFeaturedCourseAction,
  removeFeaturedCourseAction,
  updateHomepageSettingsAction,
} from "@/app/admin/homepage/actions";

export default async function AdminHomepagePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;

  const [items, courses, settings] = await Promise.all([
    apiFetch<FeaturedCourseItem[]>("/api/admin/featured-courses"),
    apiFetch<Course[]>("/api/courses"),
    apiFetch<HomepageSettings>("/api/admin/homepage-settings"),
  ]);

  const featuredCourseIds = new Set(items.map((item) => item.course_id));
  const availableCourses = courses.filter((course) => !featuredCourseIds.has(course.id));

  return (
    <main className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">
      <AdminPageTabs tabs={SITE_CONTENT_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Homepage</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          The trust claims and instructor profile used across the whole site, and the courses featured on the
          homepage. Each value is set once here, so the homepage, footer, contact page and course pages always match.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded border border-success/40 bg-success/10 p-3 text-sm text-success">
          {success}
        </div>
      )}

      <HomepageTrustForm settings={settings} action={updateHomepageSettingsAction} />

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Featured courses</h2>
          <p className="mt-0.5 text-sm text-muted">
            Shown first in the homepage&rsquo;s Popular courses row, in this order, followed by the newest published
            courses. The first three are also used for the hero mock-up and the sample certificate (whichever has the most
            lessons).
          </p>
        </div>
        <CuratedListItems
          entityId=""
          items={items}
          availableCourses={availableCourses}
          moveItemAction={moveFeaturedCourseAction}
          removeItemAction={removeFeaturedCourseAction}
          addItemAction={addFeaturedCourseAction}
        />
      </section>
    </main>
  );
}
