import { requireRole } from "@/lib/dal";
import { createLeadFormAction } from "@/app/admin/lead-forms/actions";
import { LeadFormFieldEditor } from "@/components/admin/lead-form-field-editor";
import { SubmitButton } from "@/components/ui/submit-button";
import { AdminPageTabs, BOOKINGS_TABS } from "@/components/admin/admin-page-tabs";
import { AdminPage } from "@/components/admin/admin-page";

export default async function NewLeadFormPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;

  return (
    <AdminPage
      width="form"
      title="New Lead Form"
      description="Build a form to capture leads from classroom pages."
      tabs={<AdminPageTabs tabs={BOOKINGS_TABS} />}
    >
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}
      <form action={createLeadFormAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Name
          <input
            name="name"
            required
            placeholder="e.g. AWS Brochure Download"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <LeadFormFieldEditor defaultValue={[]} />
        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </AdminPage>
  );
}
