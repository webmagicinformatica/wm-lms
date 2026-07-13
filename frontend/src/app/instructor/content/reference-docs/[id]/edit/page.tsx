import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LibraryReferenceDoc } from "@/lib/types";
import {
  deleteLibraryReferenceDocAction,
  updateLibraryReferenceDocAction,
} from "@/app/instructor/content/actions";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { SubmitButton } from "@/components/ui/submit-button";

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2";

export default async function EditLibraryReferenceDocPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN", "INSTRUCTOR");
  const { id } = await params;
  const { error } = await searchParams;
  const doc = await apiFetch<LibraryReferenceDoc>(`/api/content/reference-docs/${id}`);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <Link href="/instructor/content" className="text-sm text-muted hover:underline">
        ← Back to Content Library
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">{doc.title}</h1>
        <p className="text-sm text-muted">
          Used in {doc.attachment_count} course{doc.attachment_count === 1 ? "" : "s"}
        </p>
      </div>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <form
        action={updateLibraryReferenceDocAction.bind(null, doc.id)}
        className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4"
      >
        <label className="flex flex-col gap-1 text-sm">
          Title
          <input name="title" defaultValue={doc.title} required className={fieldClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          File URL
          <input id="doc-edit-file-url" name="file_url" defaultValue={doc.file_url} required className={fieldClass} />
        </label>
        <FileUploadField targetInputId="doc-edit-file-url" kind="REFERENCE_DOC" />
        <label className="flex flex-col gap-1 text-sm">
          File type
          <input name="file_type" defaultValue={doc.file_type} className={fieldClass} />
        </label>
        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
      </form>

      <form action={deleteLibraryReferenceDocAction.bind(null, doc.id)}>
        <SubmitButton className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-600">
          Delete document
        </SubmitButton>
      </form>
    </main>
  );
}
