import { RepeatableRowField } from "@/components/admin/repeatable-row-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { LearningPathDetail } from "@/lib/types";

/**
 * Public-page content for a learning path: "What you'll be able to do",
 * "Who it's for", "Before you start" and the FAQ. Each section on the public
 * page stays hidden while its field is empty.
 */
export function LearningPathContentForm({
  path,
  updateAction,
}: {
  path: LearningPathDetail;
  updateAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <FieldGroup title="What you'll be able to do">
        <RepeatableRowField
          name="outcomes"
          label="One outcome per row (checklist on the Overview section)"
          fields={[{ key: "text", label: "e.g. Build and deploy gen AI apps with Amazon Bedrock" }]}
          defaultValue={path.outcomes.map((text) => ({ text }))}
        />
      </FieldGroup>

      <FieldGroup title="Who it's for">
        <label className="flex flex-col gap-1 text-sm">
          Audience
          <textarea
            name="audience"
            rows={3}
            defaultValue={path.audience ?? ""}
            placeholder="e.g. Developers and cloud engineers who want to build with generative AI"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
      </FieldGroup>

      <FieldGroup title="Before you start">
        <label className="flex flex-col gap-1 text-sm">
          Prerequisites
          <textarea
            name="prerequisites"
            rows={3}
            defaultValue={path.prerequisites ?? ""}
            placeholder="e.g. No AI background needed -- course 1 covers the basics"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
      </FieldGroup>

      <FieldGroup title="FAQs">
        <RepeatableRowField
          name="faqs"
          label="Question / answer pairs (FAQ accordion)"
          fields={[
            { key: "question", label: "Question" },
            { key: "answer", label: "Answer", type: "textarea" },
          ]}
          defaultValue={path.faqs.map((f) => ({ question: f.question, answer: f.answer }))}
        />
      </FieldGroup>

      <p className="text-xs text-muted">
        Roadmap stage labels are set per course on the Courses tab. Exam code and level for each
        certification are set in Admin &gt; Tools &amp; Certs.
      </p>

      <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        Save
      </SubmitButton>
    </form>
  );
}
