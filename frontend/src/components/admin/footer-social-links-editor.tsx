"use client";

import { useState } from "react";

import { FOOTER_SOCIAL_PLATFORMS } from "@/lib/footer-icons";
import { FooterSocialLink } from "@/lib/types";

/** Social icon links in the bottom bar (LinkedIn, YouTube, X, GitHub). */
export function FooterSocialLinksEditor({ defaultValue }: { defaultValue: FooterSocialLink[] }) {
  const [items, setItems] = useState<FooterSocialLink[]>(defaultValue.map((s) => ({ ...s })));

  function update(index: number, patch: Partial<FooterSocialLink>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((prev) => [...prev, { platform: FOOTER_SOCIAL_PLATFORMS[0], url: "" }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="social_links" value={JSON.stringify(items)} />
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <select
            value={item.platform}
            onChange={(e) => update(index, { platform: e.target.value })}
            className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
          >
            {FOOTER_SOCIAL_PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {platform}
              </option>
            ))}
          </select>
          <input
            value={item.url}
            onChange={(e) => update(index, { url: e.target.value })}
            placeholder="https://..."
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
        + Add social link
      </button>
    </div>
  );
}
