import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category, CourseAnalytics, CourseDetail, LibraryLab, LibraryLesson, LibraryQuiz } from "@/lib/types";
import { CourseMetaForm } from "@/components/course-editor/course-meta-form";
import { SectionList } from "@/components/course-editor/section-list";
import { LabList } from "@/components/course-editor/lab-list";
import { ReferenceDocList } from "@/components/course-editor/reference-doc-list";
import { CourseAnalyticsPanel } from "@/components/course-editor/course-analytics-panel";
import { EditorTabs } from "@/components/admin/editor-tabs";
import { LiveLink } from "@/components/admin/live-link";

export default async function EditCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN", "INSTRUCTOR");
  const { id } = await params;
  const { error } = await searchParams;
  const [course, categories, libraryLessons, libraryLabs, libraryQuizzes, analytics] = await Promise.all([
    apiFetch<CourseDetail>(`/api/courses/${id}`),
    apiFetch<Category[]>("/api/catalog/categories"),
    apiFetch<LibraryLesson[]>("/api/content/lessons"),
    apiFetch<LibraryLab[]>("/api/content/labs"),
    apiFetch<LibraryQuiz[]>("/api/content/quizzes"),
    apiFetch<CourseAnalytics>(`/api/courses/${id}/analytics`),
  ]);

  const contentItemCount = course.sections.reduce(
    (total, section) => total + section.lessons.length + section.quizzes.length,
    0,
  ) + course.labs.length + course.reference_documents.length;

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{course.title}</h1>
        {course.status === "PUBLISHED" && <LiveLink href={`/courses/${course.slug}`} />}
      </div>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <EditorTabs
        tabs={[
          {
            id: "details",
            label: "Details",
            content: <CourseMetaForm course={course} categories={categories} />,
          },
          {
            id: "curriculum",
            label: "Curriculum",
            count: contentItemCount,
            content: (
              <>
                <SectionList
                  courseId={course.id}
                  sections={course.sections}
                  labs={course.labs}
                  docs={course.reference_documents}
                  libraryLessons={libraryLessons}
                  libraryLabs={libraryLabs}
                  libraryQuizzes={libraryQuizzes}
                />
                <LabList courseId={course.id} labs={course.labs} />
                <ReferenceDocList courseId={course.id} docs={course.reference_documents} />
              </>
            ),
          },
          {
            id: "analytics",
            label: "Analytics",
            content: <CourseAnalyticsPanel analytics={analytics} />,
          },
        ]}
      />
    </main>
  );
}
