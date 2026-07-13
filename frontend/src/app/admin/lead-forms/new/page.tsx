import { requireRole } from "@/lib/dal";
import { createLeadFormAction } from "@/app/admin/lead-forms/actions";
import { LeadFormFieldEditor } from "@/components/admin/lead-form-field-editor";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function NewLeadFormPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-8">
      <h1 className="text-xl font-semibold">New Lead Form</h1>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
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
    </main>
  );
}
