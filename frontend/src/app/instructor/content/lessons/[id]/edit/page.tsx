import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LibraryLessonDetail } from "@/lib/types";
import { addLessonResourceAction, deleteLibraryLessonAction } from "@/app/instructor/content/actions";
import { LessonDetailsForm, ResourceAddForm } from "@/components/course-editor/content-item-forms";
import { LessonResourceList } from "@/components/course-editor/lesson-resource-list";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EditorTabs } from "@/components/admin/editor-tabs";

export default async function EditLibraryLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN", "INSTRUCTOR");
  const { id } = await params;
  const { error } = await searchParams;
  const lesson = await apiFetch<LibraryLessonDetail>(`/api/content/lessons/${id}`);

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <Link href="/instructor/content" className="text-sm text-muted hover:underline">
        ← Back to Content Library
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">{lesson.title}</h1>
        <p className="text-sm text-muted">
          Used in {lesson.attachment_count} section{lesson.attachment_count === 1 ? "" : "s"}
        </p>
      </div>
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      <EditorTabs
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <div className="flex flex-col gap-4">
                <LessonDetailsForm lesson={lesson} />

                <form action={deleteLibraryLessonAction.bind(null, lesson.id)}>
                  <ConfirmSubmitButton
                    title="Delete this lesson?"
                    message={
                      lesson.attachment_count > 0
                        ? `It is still attached to ${lesson.attachment_count} section(s) -- detach it there first, or the delete will be refused.`
                        : "This permanently deletes the lesson. This can't be undone."
                    }
                    confirmLabel="Delete lesson"
                  >
                    Delete lesson
                  </ConfirmSubmitButton>
                </form>
              </div>
            ),
          },
          {
            id: "resources",
            label: "Resources",
            count: lesson.resources.length,
            content: (
              <section className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
                <p className="text-sm text-muted">
                  External links or reference docs students can access alongside this lesson.
                </p>
                <LessonResourceList lessonId={lesson.id} resources={lesson.resources} />
                <ResourceAddForm
                  action={addLessonResourceAction.bind(null, lesson.id)}
                  urlInputId="lesson-resource-url"
                />
              </section>
            ),
          },
        ]}
      />
    </main>
  );
}
