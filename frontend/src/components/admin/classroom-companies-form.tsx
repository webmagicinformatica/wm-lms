import Link from "next/link";

import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { Tool } from "@/lib/types";

function CompanyCheckboxes({
  companies,
  checkedIds,
}: {
  companies: Tool[];
  checkedIds: Set<string>;
}) {
  if (companies.length === 0) {
    return <p className="text-xs text-muted">None yet -- add some in Companies.</p>;
  }
  return (
    <ul className="flex flex-col gap-1">
      {companies.map((company) => (
        <li key={company.id}>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="company_ids"
              value={company.id}
              defaultChecked={checkedIds.has(company.id)}
              className="h-4 w-4 rounded border-border"
            />
            {company.name}
          </label>
        </li>
      ))}
    </ul>
  );
}

export function ClassroomCompaniesForm({
  hiringCompanies,
  financingCompanies,
  hiringPartnerIds,
  financingPartnerIds,
  updateAction,
}: {
  hiringCompanies: Tool[];
  financingCompanies: Tool[];
  hiringPartnerIds: string[];
  financingPartnerIds: string[];
  updateAction: (formData: FormData) => Promise<void>;
}) {
  const checkedIds = new Set([...hiringPartnerIds, ...financingPartnerIds]);

  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <FieldGroup title="Hiring partners">
        <CompanyCheckboxes companies={hiringCompanies} checkedIds={checkedIds} />
      </FieldGroup>

      <FieldGroup title="Financing partners">
        <CompanyCheckboxes companies={financingCompanies} checkedIds={checkedIds} />
      </FieldGroup>

      <div className="flex items-center gap-3">
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
        <Link href="/admin/tools" className="text-xs text-muted hover:text-foreground">
          Manage companies →
        </Link>
      </div>
    </form>
  );
}
