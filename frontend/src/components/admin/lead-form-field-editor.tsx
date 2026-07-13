"use client";

import { useState } from "react";

import { LeadFieldType, LeadFormField } from "@/lib/types";

type EditableField = {
  label: string;
  field_key: string;
  field_type: LeadFieldType;
  required: boolean;
  options: string;
};

const FIELD_TYPES: LeadFieldType[] = ["TEXT", "EMAIL", "PHONE", "TEXTAREA", "SELECT", "CHECKBOX"];

function slugify(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function fromLeadFormFields(fields: LeadFormField[]): EditableField[] {
  return fields
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((f) => ({
      label: f.label,
      field_key: f.field_key,
      field_type: f.field_type,
      required: f.required,
      options: (f.options ?? []).join(", "),
    }));
}

/**
 * Builds the `fields` JSON array a lead form's create/update action submits.
 * Order is implicit (array index) -- there's no separate reorder endpoint
 * here since LeadFormUpdate replaces the whole field list on save, unlike
 * Classroom's item/testimonial lists which reorder incrementally.
 */
export function LeadFormFieldEditor({ defaultValue }: { defaultValue: LeadFormField[] }) {
  const [fields, setFields] = useState<EditableField[]>(fromLeadFormFields(defaultValue));

  function update(index: number, patch: Partial<EditableField>) {
    setFields((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  }

  function addField() {
    setFields((prev) => [
      ...prev,
      { label: "", field_key: "", field_type: "TEXT", required: true, options: "" },
    ]);
  }

  function removeField(index: number) {
    setFields((prev) => prev.filter((_, i) => i !== index));
  }

  function move(index: number, direction: "up" | "down") {
    const swapWith = direction === "up" ? index - 1 : index + 1;
    if (swapWith < 0 || swapWith >= fields.length) return;
    setFields((prev) => {
      const next = [...prev];
      [next[index], next[swapWith]] = [next[swapWith], next[index]];
      return next;
    });
  }

  const payload = fields.map((f, i) => ({
    label: f.label,
    field_key: f.field_key || slugify(f.label),
    field_type: f.field_type,
    required: f.required,
    order: i,
    options:
      f.field_type === "SELECT"
        ? f.options
            .split(",")
            .map((o) => o.trim())
            .filter(Boolean)
        : null,
  }));

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="fields" value={JSON.stringify(payload)} />
      {fields.length === 0 ? (
        <p className="text-sm text-muted">No fields yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {fields.map((field, index) => (
            <li key={index} className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <input
                  value={field.label}
                  onChange={(e) => update(index, { label: e.target.value })}
                  placeholder="Label (e.g. Full Name)"
                  className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
                />
                <input
                  value={field.field_key}
                  onChange={(e) => update(index, { field_key: e.target.value })}
                  placeholder={slugify(field.label) || "field_key"}
                  className="w-40 rounded-md border border-border bg-surface px-3 py-1.5 font-mono text-xs"
                />
                <select
                  value={field.field_type}
                  onChange={(e) => update(index, { field_type: e.target.value as LeadFieldType })}
                  className="rounded-md border border-border bg-surface px-3 py-1.5"
                >
                  {FIELD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) => update(index, { required: e.target.checked })}
                    className="h-4 w-4 rounded border-border"
                  />
                  Required
                </label>
              </div>
              {field.field_type === "SELECT" && (
                <input
                  value={field.options}
                  onChange={(e) => update(index, { options: e.target.value })}
                  placeholder="comma, separated, options"
                  className="rounded-md border border-border bg-surface px-3 py-1.5"
                />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => move(index, "up")}
                  disabled={index === 0}
                  className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-background disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(index, "down")}
                  disabled={index === fields.length - 1}
                  className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-background disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => removeField(index)}
                  className="text-xs text-red-600"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={addField}
        className="self-start rounded-md border border-border px-3 py-1.5 text-sm hover:bg-background"
      >
        + Add field
      </button>
    </div>
  );
}
