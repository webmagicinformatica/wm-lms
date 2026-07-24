import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LibraryLessonDetail } from "@/lib/types";
import {
  addLessonResourceAction,
  deleteLibraryLessonAction,
  updateLibraryLessonAction,
} from "@/app/instructor/content/actions";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { SubmitButton } from "@/components/ui/submit-button";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { LessonResourceList } from "@/components/course-editor/lesson-resource-list";
import { EditorTabs } from "@/components/admin/editor-tabs";

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2";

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
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <EditorTabs
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <div className="flex flex-col gap-4">
                <form
                  action={updateLibraryLessonAction.bind(null, lesson.id)}
                  className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4"
                >
                  <label className="flex flex-col gap-1 text-sm">
                    Title
                    <input name="title" defaultValue={lesson.title} required className={fieldClass} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-xs text-muted">Video (optional)</span>
                    <input
                      name="video_url"
                      defaultValue={lesson.video_url ?? ""}
                      placeholder="YouTube URL"
                      className={fieldClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-xs text-muted">
                      Duration (minutes)
                      {lesson.video_url ? " — auto-filled from the YouTube video on save; only used as a fallback" : ""}
                    </span>
                    <input
                      name="duration_minutes"
                      type="number"
                      min={0}
                      step="1"
                      defaultValue={lesson.duration_seconds ? Math.round(lesson.duration_seconds / 60) : ""}
                      placeholder="e.g. 12"
                      className={fieldClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-xs text-muted">Text / notes (optional)</span>
                    <RichTextEditor name="body_content" defaultValue={lesson.body_content} />
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="is_preview" defaultChecked={lesson.is_preview} /> Free preview
                  </label>
                  <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                    Save
                  </SubmitButton>
                </form>

                <form action={deleteLibraryLessonAction.bind(null, lesson.id)}>
                  <SubmitButton className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-600">
                    Delete lesson
                  </SubmitButton>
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

                <form
                  action={addLessonResourceAction.bind(null, lesson.id)}
                  className="flex flex-col gap-3 rounded-md border border-dashed border-border p-3"
                >
                  <label className="flex flex-col gap-1 text-sm">
                    Title
                    <input name="title" required className={fieldClass} placeholder="e.g. Cheat sheet" />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    Type
                    <select name="type" defaultValue="EXTERNAL_LINK" className={fieldClass}>
                      <option value="EXTERNAL_LINK">External link</option>
                      <option value="FILE">Reference doc</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    URL
                    <input id="lesson-resource-url" name="url" required className={fieldClass} placeholder="https://..." />
                  </label>
                  <FileUploadField targetInputId="lesson-resource-url" kind="LESSON_RESOURCE" />
                  <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                    Add resource
                  </SubmitButton>
                </form>
              </section>
            ),
          },
        ]}
      />
    </main>
  );
}
