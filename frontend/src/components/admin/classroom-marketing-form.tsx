import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { ClassroomDetail } from "@/lib/types";

export function ClassroomMarketingForm({
  classroom,
  updateAction,
}: {
  classroom: ClassroomDetail;
  updateAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <FieldGroup title="Landing page basics">
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Duration
            <input
              name="duration_text"
              defaultValue={classroom.duration_text ?? ""}
              placeholder="e.g. 6 months, weekend batches"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Rating (0-5)
            <input
              name="rating"
              type="number"
              step="0.1"
              min="0"
              max="5"
              defaultValue={classroom.rating ?? ""}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Rating count
            <input
              name="rating_count"
              type="number"
              min="0"
              defaultValue={classroom.rating_count ?? ""}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Learners trained
            <input
              name="learners_count"
              type="number"
              min="0"
              defaultValue={classroom.learners_count ?? ""}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
        </div>
      </FieldGroup>

      <FieldGroup title="Why join (one per line)">
        <textarea
          name="highlights"
          defaultValue={classroom.highlights.join("\n")}
          rows={4}
          placeholder="Official curriculum&#10;Live mentoring&#10;Job assistance"
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
      </FieldGroup>

      <FieldGroup title="Who this is for (one per line)">
        <textarea
          name="who_this_is_for"
          defaultValue={classroom.who_this_is_for.join("\n")}
          rows={3}
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
      </FieldGroup>

      <FieldGroup title="Prerequisites (one per line)">
        <textarea
          name="prerequisites"
          defaultValue={classroom.prerequisites.join("\n")}
          rows={3}
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
      </FieldGroup>

      <FieldGroup title="Skills covered (one per line)">
        <textarea
          name="skills_covered"
          defaultValue={classroom.skills_covered.join("\n")}
          rows={3}
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
      </FieldGroup>

      <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        Save
      </SubmitButton>
    </form>
  );
}
