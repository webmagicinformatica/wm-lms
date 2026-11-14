import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LibraryLabDetail } from "@/lib/types";
import {
  addLabResourceAction,
  deleteLibraryLabAction,
  updateLibraryLabAction,
} from "@/app/instructor/content/actions";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { LabResourceList } from "@/components/course-editor/lab-resource-list";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { SubmitButton } from "@/components/ui/submit-button";
import { EditorTabs } from "@/components/admin/editor-tabs";

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2";

export default async function EditLibraryLabPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN", "INSTRUCTOR");
  const { id } = await params;
  const { error } = await searchParams;
  const lab = await apiFetch<LibraryLabDetail>(`/api/content/labs/${id}`);

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <Link href="/instructor/content" className="text-sm text-muted hover:underline">
        ← Back to Content Library
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">{lab.title}</h1>
        <p className="text-sm text-muted">
          Used in {lab.attachment_count} course{lab.attachment_count === 1 ? "" : "s"}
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
                  action={updateLibraryLabAction.bind(null, lab.id)}
                  className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4"
                >
                  <label className="flex flex-col gap-1 text-sm">
                    Title
                    <input name="title" defaultValue={lab.title} required className={fieldClass} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-xs text-muted">Video (optional)</span>
                    <input
                      name="video_url"
                      defaultValue={lab.video_url ?? ""}
                      placeholder="YouTube URL"
                      className={fieldClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-xs text-muted">Instructions (optional)</span>
                    <RichTextEditor name="description" defaultValue={lab.description} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-xs text-muted">
                      Duration (minutes)
                      {lab.video_url ? " — auto-filled from the YouTube video on save; only used as a fallback" : " — feeds into the course's total duration"}
                    </span>
                    <input
                      name="duration_minutes"
                      type="number"
                      min={0}
                      step="1"
                      defaultValue={lab.duration_seconds ? Math.round(lab.duration_seconds / 60) : ""}
                      placeholder="e.g. 30"
                      className={fieldClass}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="is_preview" defaultChecked={lab.is_preview ?? false} /> Free preview
                    <span className="text-xs text-muted">(anyone can open it, even without enrolling)</span>
                  </label>
                  <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                    Save
                  </SubmitButton>
                </form>

                <form action={deleteLibraryLabAction.bind(null, lab.id)}>
                  <SubmitButton className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-600">
                    Delete lab
                  </SubmitButton>
                </form>
              </div>
            ),
          },
          {
            id: "resources",
            label: "Resources",
            count: lab.resources.length,
            content: (
              <section className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
                <p className="text-sm text-muted">
                  Reference docs or external links students can access alongside this lab.
                </p>
                <LabResourceList labId={lab.id} resources={lab.resources} />

                <form
                  action={addLabResourceAction.bind(null, lab.id)}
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
                    <input id="lab-resource-url" name="url" required className={fieldClass} placeholder="https://..." />
                  </label>
                  <FileUploadField targetInputId="lab-resource-url" kind="LESSON_RESOURCE" />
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
