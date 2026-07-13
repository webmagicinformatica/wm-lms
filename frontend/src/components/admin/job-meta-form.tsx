"use client";

import { useState } from "react";

import { SubmitButton } from "@/components/ui/submit-button";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { CategorySelect } from "@/components/ui/category-select";
import { FieldGroup } from "@/components/ui/field-group";
import { formatTagNames } from "@/lib/tags";
import { ApplyMethod, Category, Job } from "@/lib/types";

const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "FREELANCE"] as const;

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
