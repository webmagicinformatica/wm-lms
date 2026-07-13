import Link from "next/link";

import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { LeadForm } from "@/lib/types";

export function ClassroomLeadFormSelect({
  leadForms,
  selectedId,
  updateAction,
}: {
  leadForms: LeadForm[];
  selectedId: string | null;
  updateAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <FieldGroup title="Lead-capture form">
        <p className="text-xs text-muted">
          When set, downloading the brochure/course content requires filling this form first.
        </p>
        <label className="flex flex-col gap-1 text-sm">
          Form
          <select
            name="lead_form_id"
            defaultValue={selectedId ?? ""}
            className="rounded-md border border-border bg-surface px-3 py-2"
          >
            <option value="">None (ungated download)</option>
            {leadForms.map((form) => (
              <option key={form.id} value={form.id}>
                {form.name}
              </option>
            ))}
          </select>
        </label>
      </FieldGroup>

      <div className="flex items-center gap-3">
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
        <Link href="/admin/lead-forms" className="text-xs text-muted hover:text-foreground">
          Manage lead forms →
        </Link>
      </div>
    </form>
  );
}
