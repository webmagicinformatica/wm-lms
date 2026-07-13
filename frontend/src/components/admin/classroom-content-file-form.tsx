import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { ClassroomDetail } from "@/lib/types";

export function ClassroomContentFileForm({
  classroom,
  updateAction,
}: {
  classroom: ClassroomDetail;
  updateAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <FieldGroup title="Brochure / course content file">
        <p className="text-xs text-muted">
          Shown as a &quot;Download Brochure&quot; button on the classroom page. Leave empty to
          hide the button.
        </p>
        <label className="flex flex-col gap-1 text-sm">
          File
          <input
            id="brochure-file-url"
            name="brochure_file_url"
            defaultValue={classroom.brochure_file_url ?? ""}
            placeholder="https://..."
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
          <FileUploadField
            targetInputId="brochure-file-url"
            fileNameInputId="brochure-file-name"
            kind="CLASSROOM_BROCHURE"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Display name
          <input
            id="brochure-file-name"
            name="brochure_file_name"
            defaultValue={classroom.brochure_file_name ?? ""}
            placeholder="e.g. AWS-Cloud-Architect-Brochure.pdf"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
      </FieldGroup>

      <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        Save
      </SubmitButton>
    </form>
  );
}
