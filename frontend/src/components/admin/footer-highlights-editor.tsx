"use client";

import { useState } from "react";

import { FOOTER_ICON_KEYS } from "@/lib/footer-icons";
import { FooterHighlight } from "@/lib/types";

type EditableHighlight = { icon_key: string; label: string };

function fromHighlights(highlights: FooterHighlight[]): EditableHighlight[] {
  return highlights.map((h) => ({ icon_key: h.icon_key ?? "", label: h.label }));
}

/** The 3 feature badges under the footer tagline (icon + short label). */
export function FooterHighlightsEditor({ defaultValue }: { defaultValue: FooterHighlight[] }) {
  const [items, setItems] = useState<EditableHighlight[]>(fromHighlights(defaultValue));

  function update(index: number, patch: Partial<EditableHighlight>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((prev) => [...prev, { icon_key: FOOTER_ICON_KEYS[0], label: "" }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  const payload = items.map((item) => ({ icon_key: item.icon_key || null, label: item.label }));

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="highlights" value={JSON.stringify(payload)} />
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <select
            value={item.icon_key}
            onChange={(e) => update(index, { icon_key: e.target.value })}
            className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
          >
            {FOOTER_ICON_KEYS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
          <input
            value={item.label}
            onChange={(e) => update(index, { label: e.target.value })}
            placeholder="e.g. Instructor-Led Training"
            className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
          />
          <button type="button" onClick={() => removeItem(index)} className="text-xs text-red-600">
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="self-start rounded-md border border-border px-3 py-1.5 text-sm hover:bg-background"
      >
        + Add highlight
      </button>
    </div>
  );
}
