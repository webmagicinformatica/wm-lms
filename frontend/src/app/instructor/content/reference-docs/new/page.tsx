import { requireRole } from "@/lib/dal";
import { createLibraryReferenceDocAction } from "@/app/instructor/content/actions";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function NewLibraryReferenceDocPage() {
  await requireRole("ADMIN", "INSTRUCTOR");

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form action={createLibraryReferenceDocAction} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">New Reference Document</h1>
        <input
          name="title"
          type="text"
          placeholder="Document title"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <input
          id="new-doc-file-url"
          name="file_url"
          placeholder="File URL"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <FileUploadField targetInputId="new-doc-file-url" kind="REFERENCE_DOC" />
        <input
          name="file_type"
          placeholder="File type (e.g. pdf)"
          defaultValue="pdf"
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </main>
  );
}
