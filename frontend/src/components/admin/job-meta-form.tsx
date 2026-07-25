"use client";

import { useState } from "react";

import { SubmitButton } from "@/components/ui/submit-button";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { CategorySelect } from "@/components/ui/category-select";
import { FieldGroup } from "@/components/ui/field-group";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { formatTagNames } from "@/lib/tags";
import { ApplyMethod, Category, Job } from "@/lib/types";

const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "FREELANCE"] as const;
const WORK_MODES = ["ONSITE", "HYBRID", "REMOTE"] as const;

export function JobMetaForm({
  job,
  categories,
  action,
  submitLabel = "Save",
}: {
  job?: Job;
  categories: Category[];
  action: (formData: FormData) => Promise<void>;
  submitLabel?: string;
}) {
  const [applyMethod, setApplyMethod] = useState<ApplyMethod>(job?.apply_method ?? "EXTERNAL_LINK");

  return (
    <form action={action} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <FieldGroup title="Basic info">
            <label className="flex flex-col gap-1 text-sm">
              Title
              <input
                name="title"
                defaultValue={job?.title}
                required
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Company
              <input
                name="company_name"
                defaultValue={job?.company_name}
                required
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Company logo (optional)
              <input
                id="job-logo-url"
                name="logo_url"
                defaultValue={job?.logo_url ?? ""}
                placeholder="https://..."
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
            <FileUploadField targetInputId="job-logo-url" kind="JOB_LOGO" />
            <label className="flex flex-col gap-1 text-sm">
              Description
              <RichTextEditor name="description" defaultValue={job?.description} />
            </label>
          </FieldGroup>

          <FieldGroup title="How to apply">
            <label className="flex flex-col gap-1 text-sm">
              Method
              <select
                name="apply_method"
                value={applyMethod}
                onChange={(e) => setApplyMethod(e.target.value as ApplyMethod)}
                className="rounded-md border border-border bg-surface px-3 py-2"
              >
                <option value="EXTERNAL_LINK">External link</option>
                <option value="EMAIL">Email</option>
              </select>
            </label>
            {applyMethod === "EXTERNAL_LINK" ? (
              <label className="flex flex-col gap-1 text-sm">
                Apply URL
                <input
                  name="apply_url"
                  defaultValue={job?.apply_url ?? ""}
                  placeholder="https://..."
                  required
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
            ) : (
              <label className="flex flex-col gap-1 text-sm">
                Apply email
                <input
                  name="apply_email"
                  type="email"
                  defaultValue={job?.apply_email ?? ""}
                  placeholder="hr@company.com"
                  required
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
            )}
          </FieldGroup>
        </div>

        <div className="flex flex-col gap-4">
          <FieldGroup title="Position">
            <label className="flex flex-col gap-1 text-sm">
              Location
              <input
                name="location"
                defaultValue={job?.location ?? ""}
                placeholder="Remote / Bengaluru"
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Employment type
              <select
                name="employment_type"
                defaultValue={job?.employment_type ?? "FULL_TIME"}
                className="rounded-md border border-border bg-surface px-3 py-2"
              >
                {EMPLOYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.replace("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Work mode
              <select
                name="work_mode"
                defaultValue={job?.work_mode ?? "ONSITE"}
                className="rounded-md border border-border bg-surface px-3 py-2"
              >
                {WORK_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode.charAt(0) + mode.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </label>
          </FieldGroup>

          <FieldGroup title="Salary & experience (optional)">
            <div className="flex gap-2">
              <label className="flex flex-1 flex-col gap-1 text-sm">
                Min salary
                <input
                  name="salary_min"
                  type="number"
                  min={0}
                  defaultValue={job?.salary_min ?? ""}
                  placeholder="800000"
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
              <label className="flex flex-1 flex-col gap-1 text-sm">
                Max salary
                <input
                  name="salary_max"
                  type="number"
                  min={0}
                  defaultValue={job?.salary_max ?? ""}
                  placeholder="1200000"
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-sm">
              Currency
              <input
                name="salary_currency"
                defaultValue={job?.salary_currency ?? "INR"}
                className="w-24 rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
            <div className="flex gap-2">
              <label className="flex flex-1 flex-col gap-1 text-sm">
                Min experience (yrs)
                <input
                  name="experience_min_years"
                  type="number"
                  min={0}
                  defaultValue={job?.experience_min_years ?? ""}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
              <label className="flex flex-1 flex-col gap-1 text-sm">
                Max experience (yrs)
                <input
                  name="experience_max_years"
                  type="number"
                  min={0}
                  defaultValue={job?.experience_max_years ?? ""}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
            </div>
          </FieldGroup>

          <FieldGroup title="Organization">
            <label className="flex flex-col gap-1 text-sm">
              Category
              <CategorySelect categories={categories} defaultValue={job?.category?.id} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Tags
              <input
                name="tags"
                placeholder="comma, separated, tags"
                defaultValue={job ? formatTagNames(job.tags) : ""}
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
          </FieldGroup>
        </div>
      </div>

      <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
