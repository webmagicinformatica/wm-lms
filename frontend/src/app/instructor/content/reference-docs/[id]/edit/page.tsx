import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LibraryReferenceDoc } from "@/lib/types";
import { deleteLibraryReferenceDocAction } from "@/app/instructor/content/actions";
import { ReferenceDocDetailsForm } from "@/components/course-editor/content-item-forms";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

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
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      <ReferenceDocDetailsForm doc={doc} />

      <form action={deleteLibraryReferenceDocAction.bind(null, doc.id)}>
        <ConfirmSubmitButton
          title="Delete this document?"
          message={
            doc.attachment_count > 0
              ? `It is still attached to ${doc.attachment_count} course(s) -- detach it there first, or the delete will be refused.`
              : "This permanently deletes the document. This can't be undone."
          }
          confirmLabel="Delete document"
        >
          Delete document
        </ConfirmSubmitButton>
      </form>
    </main>
  );
}
