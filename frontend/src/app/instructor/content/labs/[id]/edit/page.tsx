import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LibraryLabDetail } from "@/lib/types";
import { addLabResourceAction, deleteLibraryLabAction } from "@/app/instructor/content/actions";
import { LabDetailsForm, ResourceAddForm } from "@/components/course-editor/content-item-forms";
import { LabResourceList } from "@/components/course-editor/lab-resource-list";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EditorTabs } from "@/components/admin/editor-tabs";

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
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      <EditorTabs
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <div className="flex flex-col gap-4">
                <LabDetailsForm lab={lab} />

                <form action={deleteLibraryLabAction.bind(null, lab.id)}>
                  <ConfirmSubmitButton
                    title="Delete this lab?"
                    message={
                      lab.attachment_count > 0
                        ? `It is still attached to ${lab.attachment_count} course(s) -- detach it there first, or the delete will be refused.`
                        : "This permanently deletes the lab. This can't be undone."
                    }
                    confirmLabel="Delete lab"
                  >
                    Delete lab
                  </ConfirmSubmitButton>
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
                <ResourceAddForm action={addLabResourceAction.bind(null, lab.id)} urlInputId="lab-resource-url" />
              </section>
            ),
          },
        ]}
      />
    </main>
  );
}
