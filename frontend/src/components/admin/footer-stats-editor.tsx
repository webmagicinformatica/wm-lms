"use client";

import { useState } from "react";

import { FOOTER_ICON_KEYS } from "@/lib/footer-icons";
import { FooterStat } from "@/lib/types";

type EditableStat = { icon_key: string; label: string; value: string };

function fromStats(stats: FooterStat[]): EditableStat[] {
  return stats.map((s) => ({ icon_key: s.icon_key ?? "", label: s.label, value: s.value }));
}

/** The trust-signal stat bar (e.g. "Trusted by / {learners} Learners"). {learners} and
 * {rating} are filled from Admin > Website & SEO > Homepage, so the footer
 * always matches the homepage. */
export function FooterStatsEditor({ defaultValue }: { defaultValue: FooterStat[] }) {
  const [items, setItems] = useState<EditableStat[]>(fromStats(defaultValue));

  function update(index: number, patch: Partial<EditableStat>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((prev) => [...prev, { icon_key: FOOTER_ICON_KEYS[0], label: "", value: "" }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  const payload = items.map((item) => ({ icon_key: item.icon_key || null, label: item.label, value: item.value }));

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="stats" value={JSON.stringify(payload)} />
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
            placeholder="Label (e.g. Trusted by)"
            className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
          />
          <input
            value={item.value}
            onChange={(e) => update(index, { value: e.target.value })}
            placeholder="Value (e.g. {learners} Learners)"
            className="w-40 rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
          />
          <button type="button" onClick={() => removeItem(index)} className="text-xs text-danger">
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="self-start rounded-md border border-border px-3 py-1.5 text-sm hover:bg-background"
      >
        + Add stat
      </button>
      <p className="text-xs text-muted">
        Type <code className="rounded bg-background px-1">{"{learners}"}</code> or{" "}
        <code className="rounded bg-background px-1">{"{rating}"}</code> to show the learner count and rating set in
        Homepage settings, so they always match the homepage.
      </p>
    </div>
  );
}
