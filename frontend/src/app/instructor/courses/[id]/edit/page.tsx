import Link from "next/link";
import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { isCourseAILive, lessonBadge, type CourseAI, type LessonBadge } from "@/lib/course-studio";
import { AutoRefresh } from "@/components/admin/course-studio/auto-refresh";
import { AIProgressBanner } from "@/components/course-editor/ai/ai-progress-banner";
import { AISectionPane } from "@/components/course-editor/ai/ai-section-pane";
import { CurriculumAIActions } from "@/components/course-editor/ai/curriculum-ai-actions";
import { Category, CourseAnalytics, CourseDetail, LibraryLab, LibraryLesson, LibraryQuiz } from "@/lib/types";
import { deleteCourseAction, publishCourseAction } from "@/app/instructor/courses/actions";
import { COURSE_META_FORM_ID, CourseMetaForm } from "@/components/course-editor/course-meta-form";
import { CourseAnalyticsPanel } from "@/components/course-editor/course-analytics-panel";
import { CourseEditorTabPanel, CourseEditorTabs } from "@/components/course-editor/course-editor-tabs";
import { CourseSaveBar } from "@/components/course-editor/course-save-bar";
import { CurriculumItemPane } from "@/components/course-editor/curriculum-item-pane";
import { buildCurriculumTree, parseItemKey } from "@/components/course-editor/curriculum-model";
import { CurriculumTree } from "@/components/course-editor/curriculum-tree";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

/**
 * The course's AI state (Phase 8b) for an admin, or null to hide every AI
 * tool: studio off, not allowed, or the endpoint failing must never break
 * the editor itself.
 */
async function loadCourseAI(courseId: string): Promise<{ ai: CourseAI | null; off: boolean }> {
  try {
    const ai = await apiFetch<CourseAI>(`/api/admin/course-studio/courses/${courseId}/ai`);
    // Studio switched off: the tools stay hidden, but the admin is told where to turn them on.
    return ai?.enabled ? { ai, off: false } : { ai: null, off: true };
  } catch {
    return { ai: null, off: false };
  }
}

/** Shown to admins in the curriculum while the AI course studio is switched off. */
function AIOffCard() {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-dashed border-accent/40 bg-accent/5 p-3 text-sm">
      <p className="font-medium">AI tools are switched off</p>
      <p className="text-xs text-muted">
        Turn on the AI course studio to fill empty lessons, add sections and make videos with AI from here.
      </p>
      <Link href="/admin/course-studio/settings" className="inline-flex min-h-10 w-fit items-center text-sm font-medium text-accent hover:text-accent-hover">
        Turn it on in Settings →
      </Link>
    </div>
  );
}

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
  const [course, categories, libraryLessons, libraryLabs, libraryQuizzes, analytics, aiState] = await Promise.all([
    apiFetch<CourseDetail>(`/api/courses/${id}`),
    apiFetch<Category[]>("/api/catalog/categories"),
    apiFetch<LibraryLesson[]>("/api/content/lessons"),
    apiFetch<LibraryLab[]>("/api/content/labs"),
    apiFetch<LibraryQuiz[]>("/api/content/quizzes"),
    apiFetch<CourseAnalytics>(`/api/courses/${id}/analytics`),
    session.role === "ADMIN" ? loadCourseAI(id) : Promise.resolve({ ai: null, off: false }),
  ]);
  const ai = aiState.ai;

  const editPath = `/instructor/courses/${course.id}/edit`;
  const tree = buildCurriculumTree(course);
  const selection = parseItemKey(item);
  const aiSection = Boolean(ai) && item === "ai-section";
  const selectedKey = selection ? `${selection.kind}:${selection.id}` : null;
  // A selected curriculum item implies the Curriculum tab when none is given.
  const defaultTab = selection || item === "ai-section" ? "curriculum" : "details";

  const badges: Record<string, LessonBadge> = {};
  const emptyLessons: { id: string; title: string }[] = [];
  if (ai) {
    const empty = new Set(ai.empty_lesson_ids);
    for (const section of course.sections) {
      for (const lesson of section.lessons) {
        const badge = lessonBadge(ai.lessons[lesson.id]);
        if (badge) badges[`lesson:${lesson.id}`] = badge;
        // Lessons the AI is already writing aren't offered again.
        const busy = ["queued", "running"].includes(ai.lessons[lesson.id]?.status ?? "");
        if (empty.has(lesson.id) && !busy && !emptyLessons.some((l) => l.id === lesson.id)) {
          emptyLessons.push({ id: lesson.id, title: lesson.title });
        }
      }
    }
  }
  const showBanner = ai !== null && ai.active.job_ids.length > 0 && (ai.active.items_total > 0 || ai.active.paused_reason !== null);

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
            // Drafts/archived courses render for ADMIN and the owning
            // instructor only (GET /api/catalog/courses/{slug}).
            previewHref={`/courses/${course.slug}`}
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
              className="rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger"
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
              className="flex flex-col gap-3 rounded-lg border border-danger/40 p-4"
            >
              <h2 id="danger-zone-heading" className="text-sm font-semibold text-danger">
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
                    confirmLabel="Delete course"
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

          <CourseEditorTabPanel id="curriculum" className="flex min-w-0 flex-col gap-6">
            {ai && <AutoRefresh active={isCourseAILive(ai)} intervalMs={8000} />}
            {showBanner && ai && <AIProgressBanner courseId={course.id} active={ai.active} />}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(18rem,24rem)_minmax(0,1fr)] lg:items-start">
              <div className="lg:sticky lg:top-40 lg:max-h-[calc(100dvh-4rem-11rem)] lg:overflow-y-auto lg:pr-1">
                <CurriculumTree
                  courseId={course.id}
                  tree={tree}
                  selected={selectedKey}
                  badges={ai ? badges : undefined}
                  aiActions={
                    ai ? (
                      <CurriculumAIActions
                        courseId={course.id}
                        emptyLessons={emptyLessons}
                        perLesson={ai.estimate_inr.fill_per_lesson}
                        addSectionHref={`${editPath}?tab=curriculum&item=ai-section`}
                        addSectionSelected={aiSection}
                      />
                    ) : aiState.off ? (
                      <AIOffCard />
                    ) : undefined
                  }
                />
              </div>
              {aiSection && ai ? (
                <AISectionPane courseId={course.id} jobs={ai.section_jobs} perLesson={ai.estimate_inr.fill_per_lesson} />
              ) : (
                <CurriculumItemPane
                  course={course}
                  item={item}
                  editPath={editPath}
                  libraryLessons={libraryLessons}
                  libraryLabs={libraryLabs}
                  libraryQuizzes={libraryQuizzes}
                  ai={ai}
                />
              )}
            </div>
          </CourseEditorTabPanel>

          <CourseEditorTabPanel id="analytics">
            <CourseAnalyticsPanel analytics={analytics} />
          </CourseEditorTabPanel>
        </div>
      </CourseEditorTabs>
    </main>
  );
}
