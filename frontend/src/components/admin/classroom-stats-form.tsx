import { RepeatableRowField } from "@/components/admin/repeatable-row-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { ClassroomDetail } from "@/lib/types";

export function ClassroomStatsForm({
  classroom,
  updateAction,
}: {
  classroom: ClassroomDetail;
  updateAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <FieldGroup title="Hero stat chips">
        <RepeatableRowField
          name="hero_stats"
          label="Shown in the hero band (e.g. 50,000+ / Learners)"
          fields={[
            { key: "value", label: "Value" },
            { key: "label", label: "Label" },
          ]}
          defaultValue={classroom.hero_stats.map((row) => ({ value: row.value, label: row.label }))}
        />
      </FieldGroup>

      <FieldGroup title="Market / career opportunity stats">
        <RepeatableRowField
          name="market_stats"
          label="Career-opportunity section"
          fields={[
            { key: "value", label: "Value" },
            { key: "label", label: "Label" },
            { key: "description", label: "Description (optional)" },
          ]}
          defaultValue={classroom.market_stats.map((row) => ({
            value: row.value,
            label: row.label,
            description: row.description ?? "",
          }))}
        />
      </FieldGroup>

      <FieldGroup title="Batch demographic profile">
        <RepeatableRowField
          name="batch_profile"
          label="e.g. Working professionals / 65"
          fields={[
            { key: "label", label: "Label" },
            { key: "percentage", label: "Percentage", type: "number" },
          ]}
          defaultValue={classroom.batch_profile.map((row) => ({
            label: row.label,
            percentage: String(row.percentage),
          }))}
        />
      </FieldGroup>

      <FieldGroup title="Career support features">
        <RepeatableRowField
          name="career_support_features"
          label="Cards shown in the career support section"
          fields={[
            { key: "title", label: "Title" },
            { key: "description", label: "Description" },
          ]}
          defaultValue={classroom.career_support_features}
        />
      </FieldGroup>

      <FieldGroup title="FAQs">
        <RepeatableRowField
          name="faqs"
          label="Question / answer pairs"
          fields={[
            { key: "question", label: "Question" },
            { key: "answer", label: "Answer" },
          ]}
          defaultValue={classroom.faqs}
        />
      </FieldGroup>

      <FieldGroup title="Financing">
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Note
            <input
              name="financing_note"
              defaultValue={classroom.financing_note ?? ""}
              placeholder="e.g. 0% interest, no hidden costs"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Installment amount
            <input
              name="installment_amount"
              type="number"
              step="0.01"
              defaultValue={classroom.installment_amount ?? ""}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Installment months
            <input
              name="installment_months"
              type="number"
              min="0"
              defaultValue={classroom.installment_months ?? ""}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
        </div>
      </FieldGroup>

      <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        Save
      </SubmitButton>
    </form>
  );
}
