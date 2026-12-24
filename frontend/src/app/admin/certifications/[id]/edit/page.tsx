import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CertificationDetail, Category, Course } from "@/lib/types";
import { CuratedListMetaForm } from "@/components/admin/curated-list-meta-form";
import { CuratedListItems } from "@/components/admin/curated-list-items";
import { EditorTabs } from "@/components/admin/editor-tabs";
import { PathJobsForm } from "@/components/admin/path-jobs-form";
import { LiveLink } from "@/components/admin/live-link";
import { CertificationContentForm, CertificationExamForm } from "@/components/admin/certification-content-form";
import { DomainsPanel } from "@/components/admin/path-ai/domains-panel";
import { ImprovePanel } from "@/components/admin/path-ai/improve-panel";
import { loadProposals, pathAiEnabled } from "@/components/admin/path-ai/server";
import { latestOf, type DomainsProposal, type ImproveProposal } from "@/lib/path-ai";
import {
  addCertificationItemAction,
  deleteCertificationAction,
  moveCertificationItemAction,
  publishCertificationAction,
  removeCertificationItemAction,
  updateCertificationAction,
  updateCertificationContentAction,
  updateCertificationJobsAction,
  updateCertificationExamAction,
  updateCertificationItemStageAction,
} from "@/app/admin/certifications/actions";

export default async function EditCertificationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; tab?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const { error, tab } = await searchParams;

  const [certification, courses, categories, aiOn] = await Promise.all([
    apiFetch<CertificationDetail>(`/api/admin/certifications/${id}`),
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Category[]>("/api/catalog/categories"),
    pathAiEnabled(),
  ]);
  const proposals = aiOn ? await loadProposals("certification", id) : null;
  const improve = latestOf<ImproveProposal>(proposals, "improve");
  const domainMap = latestOf<DomainsProposal>(proposals, "domains");
  const ordered = [...certification.items].sort((a, b) => a.order - b.order);

  const memberCourseIds = new Set(certification.items.map((item) => item.course_id));
  const availableCourses = courses.filter((course) => !memberCourseIds.has(course.id));

  return (
    <main className="mx-auto flex w-full min-w-0 max-w-[1600px] flex-1 flex-col gap-6 p-4 sm:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="min-w-0 break-words text-2xl font-semibold">{certification.title}</h1>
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
        defaultTabId={tab}
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <CuratedListMetaForm
                key={certification.description ?? ""}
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
            id: "exam",
            label: "Exam details",
            content: (
              <CertificationExamForm
                key={JSON.stringify(certification.exam_domains)}
                certification={certification}
                updateAction={updateCertificationExamAction.bind(null, certification.id)}
              />
            ),
          },
          {
            id: "content",
            label: "Page content",
            content: (
              <CertificationContentForm
                key={JSON.stringify(certification.faqs)}
                certification={certification}
                updateAction={updateCertificationContentAction.bind(null, certification.id)}
              />
            ),
          },
          {
            id: "jobs",
            label: "Jobs",
            count: (certification.job_roles ?? []).length || undefined,
            content: (
              <PathJobsForm
                key={JSON.stringify([certification.job_roles, certification.job_keywords])}
                noun="certification"
                roles={certification.job_roles ?? []}
                keywords={certification.job_keywords ?? []}
                updateAction={updateCertificationJobsAction.bind(null, certification.id)}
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
                stageAction={updateCertificationItemStageAction}
                stagePlaceholder="Step label, e.g. Foundations"
                stageHint="Step labels show on the public prep plan as “Step 1 · Foundations”. Leave blank for just “Step 1”."
              />
            ),
          },
          ...(aiOn
            ? [
                {
                  id: "domains",
                  label: "Exam domains",
                  content: (
                    <DomainsPanel
                      key={`${domainMap?.id}:${domainMap?.status}`}
                      certificationId={certification.id}
                      latest={domainMap}
                      current={certification.exam_domains}
                      courses={[
                        ...ordered.map((i) => ({ id: i.course_id, title: i.course.title, onTrack: true })),
                        ...availableCourses.map((c) => ({ id: c.id, title: c.title, onTrack: false })),
                      ]}
                    />
                  ),
                },
                {
                  id: "ai",
                  label: "Improve with AI",
                  content: (
                    <ImprovePanel
                      key={`${improve?.id}:${improve?.status}`}
                      kind="certification"
                      targetId={certification.id}
                      latest={improve}
                      fields={["description", "faqs"]}
                      current={{ description: certification.description, faqs: certification.faqs }}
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
