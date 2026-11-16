import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category, Course, LearningPathDetail } from "@/lib/types";
import { CuratedListMetaForm } from "@/components/admin/curated-list-meta-form";
import { CuratedListItems } from "@/components/admin/curated-list-items";
import { EditorTabs } from "@/components/admin/editor-tabs";
import { LiveLink } from "@/components/admin/live-link";
import { LearningPathContentForm } from "@/components/admin/learning-path-content-form";
import {
  addLearningPathItemAction,
  deleteLearningPathAction,
  moveLearningPathItemAction,
  publishLearningPathAction,
  removeLearningPathItemAction,
  updateLearningPathAction,
  updateLearningPathContentAction,
  updateLearningPathItemStageAction,
} from "@/app/admin/learning-paths/actions";

export default async function EditLearningPathPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; tab?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const { error, tab } = await searchParams;

  const [path, courses, categories] = await Promise.all([
    apiFetch<LearningPathDetail>(`/api/admin/learning-paths/${id}`),
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Category[]>("/api/catalog/categories"),
  ]);

  const memberCourseIds = new Set(path.items.map((item) => item.course_id));
  const availableCourses = courses.filter((course) => !memberCourseIds.has(course.id));

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{path.title}</h1>
        {path.status === "PUBLISHED" && <LiveLink href={`/learning-paths/${path.slug}`} />}
      </div>
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}

      <EditorTabs
        defaultTabId={tab}
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <CuratedListMetaForm
                title={path.title}
                description={path.description}
                thumbnailUrl={path.thumbnail_url}
                status={path.status}
                kind={path.kind}
                category={path.category}
                tags={path.tags}
                tools={path.tools}
                certs={path.certs}
                categories={categories}
                updateAction={updateLearningPathAction.bind(null, path.id)}
                onPublish={publishLearningPathAction.bind(null, path.id, "PUBLISHED")}
                onUnpublish={publishLearningPathAction.bind(null, path.id, "DRAFT")}
                onDelete={deleteLearningPathAction.bind(null, path.id)}
              />
            ),
          },
          {
            id: "content",
            label: "Page content",
            content: (
              <LearningPathContentForm
                path={path}
                updateAction={updateLearningPathContentAction.bind(null, path.id)}
              />
            ),
          },
          {
            id: "courses",
            label: "Courses",
            count: path.items.length,
            content: (
              <CuratedListItems
                entityId={path.id}
                items={path.items}
                availableCourses={availableCourses}
                moveItemAction={moveLearningPathItemAction}
                removeItemAction={removeLearningPathItemAction}
                addItemAction={addLearningPathItemAction}
                stageAction={updateLearningPathItemStageAction}
              />
            ),
          },
        ]}
      />
    </main>
  );
}
