import { RepeatableRowField } from "@/components/admin/repeatable-row-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import type { PathJobRole } from "@/lib/types";

/**
 * "Jobs this path prepares you for" (PATH-08/09), shared by the learning path
 * and certification editors: the roles shown on the public page and the
 * keywords that match job titles on our job board.
 */
export function PathJobsForm({
  noun,
  roles,
  keywords,
  updateAction,
}: {
  noun: "path" | "certification";
  roles: PathJobRole[];
  keywords: string[];
  updateAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <p className="text-sm text-muted">
        These show in the &ldquo;Jobs this {noun === "path" ? "path prepares you for" : "certification helps you get"}
        &rdquo; section of the public page. Open jobs on our job board match when their title contains one of the
        keywords below as whole words. With no keywords, jobs match by sharing at least two skills with the courses
        on this {noun} instead. The section is hidden while there are no roles and no matching jobs.
      </p>

      <FieldGroup title="Job roles (up to 6)">
        <RepeatableRowField
          name="job_roles"
          label="Role title, one line on the work, and typical experience. Shown as cards on the public page."
          maxRows={6}
          fields={[
            { key: "title", label: "Role title, e.g. Cloud Engineer", maxLength: 80 },
            { key: "summary", label: "What the job involves (one line)", type: "textarea", maxLength: 200 },
            { key: "experience", label: "Experience, e.g. 0–2 years", maxLength: 40 },
          ]}
          defaultValue={roles.map((r) => ({ title: r.title, summary: r.summary, experience: r.experience }))}
        />
      </FieldGroup>

      <FieldGroup title="Job title keywords (up to 12)">
        <label className="flex flex-col gap-1 text-sm">
          Comma-separated; a job matches when its title contains any of them (not case-sensitive)
          <input
            name="job_keywords"
            defaultValue={keywords.join(", ")}
            placeholder="e.g. devops, site reliability, platform engineer"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <span className="text-xs text-muted">Each keyword up to 40 characters. Keep them specific: &ldquo;engineer&rdquo; alone matches almost every job.</span>
      </FieldGroup>

      <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        Save
      </SubmitButton>
    </form>
  );
}
