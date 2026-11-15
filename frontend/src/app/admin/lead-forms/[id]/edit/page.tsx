import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LeadForm } from "@/lib/types";
import { deleteLeadFormAction, updateLeadFormAction } from "@/app/admin/lead-forms/actions";
import { LeadFormFieldEditor } from "@/components/admin/lead-form-field-editor";
import { SubmitButton } from "@/components/ui/submit-button";
import { AdminPageTabs, BOOKINGS_TABS } from "@/components/admin/admin-page-tabs";
import { AdminPage } from "@/components/admin/admin-page";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";

export default async function EditLeadFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;
  const leadForm = await apiFetch<LeadForm>(`/api/admin/lead-forms/${id}`);

  return (
    <AdminPage
      width="form"
      title={leadForm.name}
      description="Edit the form's name and fields."
      tabs={<AdminPageTabs tabs={BOOKINGS_TABS} />}
    >
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}
      <form action={updateLeadFormAction.bind(null, id)} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Name
          <input
            name="name"
            defaultValue={leadForm.name}
            required
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <LeadFormFieldEditor defaultValue={leadForm.fields} />
        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
      </form>
      <form action={deleteLeadFormAction.bind(null, id)} className="self-start">
        <ConfirmSubmitButton
          className="rounded border border-danger/40 px-3 py-1 text-sm text-danger"
          title={`Delete "${leadForm.name}"?`}
          message="This cannot be undone."
        >
          Delete
        </ConfirmSubmitButton>
      </form>
    </AdminPage>
  );
}
