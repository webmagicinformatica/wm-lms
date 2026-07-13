"use client";

import { useState } from "react";

import { FooterLegalLink } from "@/lib/types";

/** The small legal link row in the bottom bar (Privacy Policy, Terms, etc). */
export function FooterLegalLinksEditor({ defaultValue }: { defaultValue: FooterLegalLink[] }) {
  const [items, setItems] = useState<FooterLegalLink[]>(defaultValue.map((l) => ({ ...l })));

  function update(index: number, patch: Partial<FooterLegalLink>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((prev) => [...prev, { label: "", href: "" }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="legal_links" value={JSON.stringify(items)} />
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            value={item.label}
            onChange={(e) => update(index, { label: e.target.value })}
            placeholder="Label (e.g. Privacy Policy)"
            className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
          />
          <input
            value={item.href}
            onChange={(e) => update(index, { href: e.target.value })}
            placeholder="/path"
            className="w-40 rounded-md border border-border bg-surface px-3 py-1.5 font-mono text-xs"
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
        + Add legal link
      </button>
    </div>
  );
}
