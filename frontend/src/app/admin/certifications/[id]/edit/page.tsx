import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CertificationDetail, Category, Course } from "@/lib/types";
import { CuratedListMetaForm } from "@/components/admin/curated-list-meta-form";
import { CuratedListItems } from "@/components/admin/curated-list-items";
import { EditorTabs } from "@/components/admin/editor-tabs";
import { LiveLink } from "@/components/admin/live-link";
import {
  addCertificationItemAction,
  deleteCertificationAction,
  moveCertificationItemAction,
  publishCertificationAction,
  removeCertificationItemAction,
  updateCertificationAction,
} from "@/app/admin/certifications/actions";

export default async function EditCertificationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;

  const [certification, courses, categories] = await Promise.all([
    apiFetch<CertificationDetail>(`/api/admin/certifications/${id}`),
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Category[]>("/api/catalog/categories"),
  ]);

  const memberCourseIds = new Set(certification.items.map((item) => item.course_id));
  const availableCourses = courses.filter((course) => !memberCourseIds.has(course.id));

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{certification.title}</h1>
        {certification.status === "PUBLISHED" && (
          <LiveLink href={`/certifications/${certification.slug}`} />
        )}
      </div>
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}

      <EditorTabs
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <CuratedListMetaForm
                title={certification.title}
                description={certification.description}
                thumbnailUrl={certification.thumbnail_url}
                status={certification.status}
                category={certification.category}
                tags={certification.tags}
                tools={certification.tools}
                certs={certification.certs}
                categories={categories}
                updateAction={updateCertificationAction.bind(null, certification.id)}
                onPublish={publishCertificationAction.bind(null, certification.id, "PUBLISHED")}
                onUnpublish={publishCertificationAction.bind(null, certification.id, "DRAFT")}
                onDelete={deleteCertificationAction.bind(null, certification.id)}
              />
            ),
          },
          {
            id: "courses",
            label: "Courses",
            count: certification.items.length,
            content: (
              <CuratedListItems
                entityId={certification.id}
                items={certification.items}
                availableCourses={availableCourses}
                moveItemAction={moveCertificationItemAction}
                removeItemAction={removeCertificationItemAction}
                addItemAction={addCertificationItemAction}
              />
            ),
          },
        ]}
      />
    </main>
  );
}
