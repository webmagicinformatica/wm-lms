import Link from "next/link";

import { RepeatableRowField } from "@/components/admin/repeatable-row-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { CertificationDetail } from "@/lib/types";

const INPUT = "rounded-md border border-border bg-surface px-3 py-2";
const SAVE =
  "self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover";

function TextField({
  name,
  label,
  defaultValue,
  placeholder,
  type = "text",
  hint,
}: {
  name: string;
  label: string;
  defaultValue: string | number | null | undefined;
  placeholder?: string;
  type?: string;
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue ?? ""}
        placeholder={placeholder}
        className={INPUT}
        {...(type === "number" ? { min: 1, max: 100 } : {})}
      />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

/**
 * "Exam details" tab: the exam-at-a-glance tiles, booking step and "What the
 * exam covers" on the public certification page. Each tile/section stays
 * hidden while its field is empty.
 */
export function CertificationExamForm({
  certification,
  updateAction,
}: {
  certification: CertificationDetail;
  updateAction: (formData: FormData) => Promise<void>;
}) {
  const examTool = certification.certs[0] ?? null;
  const courseOptions = certification.items.map((item) => ({ value: item.course_id, label: item.course.title }));

  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <FieldGroup title="Exam at a glance">
        {examTool ? (
          <>
            <input type="hidden" name="exam_tool_id" value={examTool.id} />
            <p className="text-xs text-muted">
              Exam code and level are stored on the linked certification &ldquo;{examTool.name}&rdquo; (also shown on
              learning path pages; editable in{" "}
              <Link href="/admin/tools" className="underline">
                Tools &amp; Certs
              </Link>
              ).
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField name="exam_code" label="Exam code" defaultValue={examTool.exam_code} placeholder="e.g. GAIL" />
              <TextField name="level" label="Level" defaultValue={examTool.level} placeholder="e.g. Foundational" />
            </div>
          </>
        ) : (
          <p className="text-xs text-muted">
            To show the exam code and level, link a certification in the Certification field on the Details tab first.
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField name="exam_duration" label="Duration" defaultValue={certification.exam_duration} placeholder="e.g. 90 minutes" />
          <TextField
            name="exam_questions"
            label="Questions"
            defaultValue={certification.exam_questions}
            placeholder="e.g. 50–60 multiple choice"
          />
          <TextField name="exam_fee" label="Exam fee" defaultValue={certification.exam_fee} placeholder="e.g. US$99 + tax" />
          <TextField
            name="exam_delivery"
            label="Delivery"
            defaultValue={certification.exam_delivery}
            placeholder="e.g. Online proctored or test centre"
          />
          <TextField
            name="official_url"
            label="Official exam guide link"
            type="url"
            defaultValue={certification.official_url}
            placeholder="https://"
            hint="Linked as “official exam guide ↗” and from the “Book and pass the exam” step."
          />
          <TextField
            name="facts_checked_on"
            label="Facts last checked on"
            type="date"
            defaultValue={certification.facts_checked_on}
            hint="Shown as “last checked …” under the tiles."
          />
        </div>
      </FieldGroup>

      <FieldGroup title="Prep plan">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField
            name="practice_target_percent"
            label="Practice score to aim for (%)"
            type="number"
            defaultValue={certification.practice_target_percent}
            placeholder="e.g. 80"
            hint="“Book … when your practice scores are consistently above N%.” Blank: “Book the exam when you’re ready.”"
          />
          <label className="flex items-center gap-2 self-center text-sm">
            <input type="checkbox" name="no_coding" defaultChecked={certification.no_coding} />
            No coding needed (adds &ldquo;no coding&rdquo; to the level chip and price box)
          </label>
        </div>
        <p className="text-xs text-muted">Step labels (&ldquo;Foundations&rdquo;, &ldquo;Exam prep&rdquo;) are set per course on the Courses tab.</p>
      </FieldGroup>

      <FieldGroup title="What the exam covers">
        <RepeatableRowField
          name="exam_domains"
          label="Exam sections from the official guide: name, weight % and the course that covers it"
          fields={[
            { key: "name", label: "Section name, e.g. Fundamentals of generative AI" },
            { key: "weight_percent", label: "Weight %", type: "number" },
            { key: "course_id", label: "Covered in (optional)", type: "select", options: courseOptions },
          ]}
          defaultValue={certification.exam_domains.map((d) => ({
            name: d.name,
            weight_percent: d.weight_percent == null ? "" : String(d.weight_percent),
            course_id: d.course_id ?? "",
          }))}
        />
      </FieldGroup>

      <SubmitButton className={SAVE}>Save</SubmitButton>
    </form>
  );
}

/** "Page content" tab: the "Am I ready?" self-check and the FAQ. */
export function CertificationContentForm({
  certification,
  updateAction,
}: {
  certification: CertificationDetail;
  updateAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <FieldGroup title="Am I ready?">
        <RepeatableRowField
          name="readiness_items"
          label="Self-check statements, one per row (visitors tick what they can already do; nothing is saved)"
          fields={[{ key: "text", label: "e.g. Explain what a large language model is" }]}
          defaultValue={certification.readiness_items.map((text) => ({ text }))}
        />
        <label className="flex max-w-xs flex-col gap-1 text-sm">
          Ticks needed to suggest skipping ahead
          <input
            name="readiness_threshold"
            type="number"
            min={1}
            defaultValue={certification.readiness_threshold ?? ""}
            placeholder="Default: 80% of the statements"
            className={INPUT}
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
          defaultValue={certification.faqs.map((f) => ({ question: f.question, answer: f.answer }))}
        />
      </FieldGroup>

      <SubmitButton className={SAVE}>Save</SubmitButton>
    </form>
  );
}
