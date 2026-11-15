import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category, CourseAnalytics, CourseDetail, LibraryLab, LibraryLesson, LibraryQuiz } from "@/lib/types";
import { deleteCourseAction, publishCourseAction } from "@/app/instructor/courses/actions";
import { COURSE_META_FORM_ID, CourseMetaForm } from "@/components/course-editor/course-meta-form";
import { CourseAnalyticsPanel } from "@/components/course-editor/course-analytics-panel";
import { CourseEditorTabPanel, CourseEditorTabs } from "@/components/course-editor/course-editor-tabs";
import { CourseSaveBar } from "@/components/course-editor/course-save-bar";
import { CurriculumItemPane } from "@/components/course-editor/curriculum-item-pane";
import { buildCurriculumTree, parseItemKey } from "@/components/course-editor/curriculum-model";
import { CurriculumTree } from "@/components/course-editor/curriculum-tree";
import { ConfirmSubmitButton } from "@/components/admin/confirm-submit-button";

export default async function EditCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; item?: string }>;
}) {
  const session = await requireRole("ADMIN", "INSTRUCTOR");
  const { id } = await params;
  const { error, item } = await searchParams;
  const [course, categories, libraryLessons, libraryLabs, libraryQuizzes, analytics] = await Promise.all([
    apiFetch<CourseDetail>(`/api/courses/${id}`),
    apiFetch<Category[]>("/api/catalog/categories"),
    apiFetch<LibraryLesson[]>("/api/content/lessons"),
    apiFetch<LibraryLab[]>("/api/content/labs"),
    apiFetch<LibraryQuiz[]>("/api/content/quizzes"),
    apiFetch<CourseAnalytics>(`/api/courses/${id}/analytics`),
  ]);

  const editPath = `/instructor/courses/${course.id}/edit`;
  const tree = buildCurriculumTree(course);
  const selection = parseItemKey(item);
  const selectedKey = selection ? `${selection.kind}:${selection.id}` : null;
  // A selected curriculum item implies the Curriculum tab when none is given.
  const defaultTab = selection ? "curriculum" : "details";

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <CourseEditorTabs
        defaultTab={defaultTab}
        tabs={[
          { id: "details", label: "Details" },
          { id: "curriculum", label: "Curriculum", count: tree.itemCount },
          { id: "pricing", label: "Pricing" },
          { id: "seo", label: "SEO" },
          { id: "certificate", label: "Certificate" },
          { id: "analytics", label: "Analytics" },
        ]}
        header={
          <CourseSaveBar
            formId={COURSE_META_FORM_ID}
            title={course.title}
            status={course.status}
            updatedAt={course.updated_at ?? null}
            previewHref={course.status === "DRAFT" || course.status === "ARCHIVED" ? null : `/courses/${course.slug}`}
            coursesHref={session.role === "ADMIN" ? "/admin/courses" : "/instructor/courses"}
            publishAction={publishCourseAction.bind(null, course.id, "PUBLISHED")}
            comingSoonAction={publishCourseAction.bind(null, course.id, "COMING_SOON")}
            draftAction={publishCourseAction.bind(null, course.id, "DRAFT")}
          />
        }
      >
        <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {/* Keyed by the last save so a status change or save re-renders the
              form from the saved values instead of keeping stale DOM input. */}
          <CourseMetaForm key={course.updated_at ?? ""} course={course} categories={categories} />

          <CourseEditorTabPanel id="details" part="danger" className="max-w-2xl">
            <section
              aria-labelledby="danger-zone-heading"
              className="flex flex-col gap-3 rounded-lg border border-red-300 p-4 dark:border-red-500/40"
            >
              <h2 id="danger-zone-heading" className="text-sm font-semibold text-red-700 dark:text-red-400">
                Danger zone
              </h2>
              {course.status === "DRAFT" ? (
                <form
                  action={deleteCourseAction.bind(null, course.id)}
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <p className="text-sm text-muted">
                    Permanently delete this draft course and its sections. Content in your library is kept.
                  </p>
                  <ConfirmSubmitButton
                    title={`Delete "${course.title}"?`}
                    message="The course, its sections and its settings are deleted permanently. Lessons, labs, quizzes and documents stay in your content library. This can't be undone."
                    confirmText="Delete course"
                  >
                    Delete course
                  </ConfirmSubmitButton>
                </form>
              ) : (
                <p className="text-sm text-muted">
                  Only draft courses can be deleted. Unpublish this course (back to draft) first.
                </p>
              )}
            </section>
          </CourseEditorTabPanel>

          <CourseEditorTabPanel
            id="curriculum"
            className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)] lg:items-start"
          >
            <div className="lg:sticky lg:top-40 lg:max-h-[calc(100dvh-4rem-11rem)] lg:overflow-y-auto lg:pr-1">
              <CurriculumTree courseId={course.id} tree={tree} selected={selectedKey} />
            </div>
            <CurriculumItemPane
              course={course}
              item={item}
              editPath={editPath}
              libraryLessons={libraryLessons}
              libraryLabs={libraryLabs}
              libraryQuizzes={libraryQuizzes}
            />
          </CourseEditorTabPanel>

          <CourseEditorTabPanel id="analytics">
            <CourseAnalyticsPanel analytics={analytics} />
          </CourseEditorTabPanel>
        </div>
      </CourseEditorTabs>
    </main>
  );
}
