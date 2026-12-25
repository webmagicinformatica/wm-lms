"use client";

import { useState } from "react";

type RowField = {
  key: string;
  label: string;
  type?: "text" | "number" | "textarea" | "select";
  /** type "select" only; an empty-value option is always offered first. */
  options?: { value: string; label: string }[];
  /** Character limit for text / textarea inputs. */
  maxLength?: number;
};

/**
 * Admin editor for a Classroom.list[dict] column (hero_stats, market_stats,
 * batch_profile, career_support_features, faqs) -- keeps an in-memory array
 * of rows and mirrors it into a single hidden JSON `<input name>` so the
 * enclosing (server-actioned) `<form>` submits the whole list as one field,
 * same spirit as the tag/tool comma-separated inputs elsewhere in this admin,
 * just JSON instead of CSV since rows have more than one field each.
 */
export function RepeatableRowField({
  name,
  label,
  fields,
  defaultValue,
  maxRows,
}: {
  name: string;
  label: string;
  fields: RowField[];
  defaultValue: Record<string, string>[];
  /** Hides "+ Add row" once this many rows exist. */
  maxRows?: number;
}) {
  const [rows, setRows] = useState<Record<string, string>[]>(
    defaultValue.length > 0 ? defaultValue : [],
  );

  function updateRow(index: number, key: string, value: string) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }

  function addRow() {
    setRows((prev) => [...prev, Object.fromEntries(fields.map((f) => [f.key, ""]))]);
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm">{label}</span>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      {rows.length === 0 ? (
        <p className="text-xs text-muted">None yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((row, index) => (
            <li key={index} className="flex flex-wrap items-center gap-2">
              {fields.map((f) =>
                f.type === "select" ? (
                  <select
                    key={f.key}
                    aria-label={f.label}
                    value={row[f.key] ?? ""}
                    onChange={(e) => updateRow(index, f.key, e.target.value)}
                    className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
                  >
                    <option value="">{f.label}</option>
                    {(f.options ?? []).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea
                    key={f.key}
                    placeholder={f.label}
                    aria-label={f.label}
                    rows={2}
                    maxLength={f.maxLength}
                    value={row[f.key] ?? ""}
                    onChange={(e) => updateRow(index, f.key, e.target.value)}
                    className="min-w-0 flex-[2_1_16rem] rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
                  />
                ) : (
                  <input
                    key={f.key}
                    type={f.type ?? "text"}
                    placeholder={f.label}
                    aria-label={f.label}
                    maxLength={f.maxLength}
                    value={row[f.key] ?? ""}
                    onChange={(e) => updateRow(index, f.key, e.target.value)}
                    className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
                  />
                ),
              )}
              <button
                type="button"
                onClick={() => removeRow(index)}
                className="text-xs text-danger"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {maxRows === undefined || rows.length < maxRows ? (
        <button
          type="button"
          onClick={addRow}
          className="self-start rounded-md border border-border px-2 py-1 text-xs hover:bg-background"
        >
          + Add row
        </button>
      ) : (
        <p className="text-xs text-muted">That&apos;s the most allowed ({maxRows}).</p>
      )}
    </div>
  );
}
