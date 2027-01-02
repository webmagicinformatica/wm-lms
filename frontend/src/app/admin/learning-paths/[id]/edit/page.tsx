import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category, Course, LearningPathDetail } from "@/lib/types";
import { CuratedListMetaForm } from "@/components/admin/curated-list-meta-form";
import { CuratedListItems } from "@/components/admin/curated-list-items";
import { EditorTabs } from "@/components/admin/editor-tabs";
import { PathJobsForm } from "@/components/admin/path-jobs-form";
import { PathPriceForm } from "@/components/admin/path-price-form";
import { LiveLink } from "@/components/admin/live-link";
import { LearningPathContentForm } from "@/components/admin/learning-path-content-form";
import { ImprovePanel } from "@/components/admin/path-ai/improve-panel";
import { loadProposals, pathAiEnabled } from "@/components/admin/path-ai/server";
import { latestOf, type ImproveProposal } from "@/lib/path-ai";
import {
  addLearningPathItemAction,
  deleteLearningPathAction,
  moveLearningPathItemAction,
  publishLearningPathAction,
  removeLearningPathItemAction,
  updateLearningPathAction,
  updateLearningPathContentAction,
  updateLearningPathJobsAction,
  updateLearningPathPriceAction,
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

  const [path, courses, categories, aiOn] = await Promise.all([
    apiFetch<LearningPathDetail>(`/api/admin/learning-paths/${id}`),
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Category[]>("/api/catalog/categories"),
    pathAiEnabled(),
  ]);
  const improve = aiOn ? latestOf<ImproveProposal>(await loadProposals("path", id), "improve") : null;
  const ordered = [...path.items].sort((a, b) => a.order - b.order);

  const memberCourseIds = new Set(path.items.map((item) => item.course_id));
  const availableCourses = courses.filter((course) => !memberCourseIds.has(course.id));

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-[1600px] flex-1 flex-col gap-6 p-4 sm:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="min-w-0 break-words text-2xl font-semibold">{path.title}</h1>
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
                key={path.description ?? ""}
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
                key={JSON.stringify([path.outcomes, path.audience, path.prerequisites, path.faqs])}
                path={path}
                updateAction={updateLearningPathContentAction.bind(null, path.id)}
              />
            ),
          },
          {
            id: "jobs",
            label: "Jobs",
            count: (path.job_roles ?? []).length || undefined,
            content: (
              <PathJobsForm
                key={JSON.stringify([path.job_roles, path.job_keywords])}
                noun="path"
                roles={path.job_roles ?? []}
                keywords={path.job_keywords ?? []}
                updateAction={updateLearningPathJobsAction.bind(null, path.id)}
              />
            ),
          },
          {
            id: "price",
            label: "Price",
            content: (
              <PathPriceForm
                key={path.price ?? ""}
                path={path}
                updateAction={updateLearningPathPriceAction.bind(null, path.id)}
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
          ...(aiOn
            ? [
                {
                  id: "ai",
                  label: "Improve with AI",
                  content: (
                    <ImprovePanel
                      key={`${improve?.id}:${improve?.status}`}
                      kind="path"
                      targetId={path.id}
                      latest={improve}
                      fields={["description", "audience", "prerequisites", "outcomes", "faqs"]}
                      current={{
                        description: path.description,
                        audience: path.audience,
                        prerequisites: path.prerequisites,
                        outcomes: path.outcomes,
                        faqs: path.faqs,
                      }}
                      currentOrder={ordered.map((i) => ({ course_id: i.course_id, title: i.course.title, stage: i.stage ?? null }))}
                    />
                  ),
                },
              ]
            : []),
        ]}
      />
    </main>
  );
}
