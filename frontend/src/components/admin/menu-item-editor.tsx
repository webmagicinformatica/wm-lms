"use client";

import { useState } from "react";

import { MENU_ICON_KEYS } from "@/components/site-nav";
import { MenuItem } from "@/lib/types";

type EditableChild = { label: string; href: string; icon_key: string };
type EditableItem = { label: string; href: string; icon_key: string; children: EditableChild[] };

function fromMenuItems(items: MenuItem[]): EditableItem[] {
  return items
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((item) => ({
      label: item.label,
      href: item.href ?? "",
      icon_key: item.icon_key ?? "",
      children: item.children
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((child) => ({
          label: child.label,
          href: child.href ?? "",
          icon_key: child.icon_key ?? "",
        })),
    }));
}

function IconSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-md border border-border bg-surface px-3 py-1.5"
    >
      <option value="">No icon</option>
      {MENU_ICON_KEYS.map((key) => (
        <option key={key} value={key}>
          {key}
        </option>
      ))}
    </select>
  );
}

/**
 * Builds the `items` JSON the site-menu update action submits. Supports one
 * level of nesting (a "dropdown" item with children) to match what site-nav
 * renders -- no deeper nesting is exposed anywhere in the UI.
 */
export function MenuItemEditor({ defaultValue }: { defaultValue: MenuItem[] }) {
  const [items, setItems] = useState<EditableItem[]>(fromMenuItems(defaultValue));

  function update(index: number, patch: Partial<EditableItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((prev) => [...prev, { label: "", href: "", icon_key: "", children: [] }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function move(index: number, direction: "up" | "down") {
    const swapWith = direction === "up" ? index - 1 : index + 1;
    if (swapWith < 0 || swapWith >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      [next[index], next[swapWith]] = [next[swapWith], next[index]];
      return next;
    });
  }

  function updateChild(itemIndex: number, childIndex: number, patch: Partial<EditableChild>) {
    setItems((prev) =>
      prev.map((item, i) =>
        i === itemIndex
          ? {
              ...item,
              children: item.children.map((child, j) =>
                j === childIndex ? { ...child, ...patch } : child,
              ),
            }
          : item,
      ),
    );
  }

  function addChild(itemIndex: number) {
    setItems((prev) =>
      prev.map((item, i) =>
        i === itemIndex
          ? { ...item, children: [...item.children, { label: "", href: "", icon_key: "" }] }
          : item,
      ),
    );
  }

  function removeChild(itemIndex: number, childIndex: number) {
    setItems((prev) =>
      prev.map((item, i) =>
        i === itemIndex
          ? { ...item, children: item.children.filter((_, j) => j !== childIndex) }
          : item,
      ),
    );
  }

  const payload = items.map((item, i) => ({
    label: item.label,
    href: item.children.length > 0 ? null : item.href || null,
    icon_key: item.icon_key || null,
    order: i,
    children: item.children.map((child, j) => ({
      label: child.label,
      href: child.href || null,
      icon_key: child.icon_key || null,
      order: j,
    })),
  }));

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="items" value={JSON.stringify(payload)} />
      {items.length === 0 ? (
        <p className="text-sm text-muted">No menu items yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item, index) => (
            <li key={index} className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={item.label}
                  onChange={(e) => update(index, { label: e.target.value })}
                  placeholder="Label (e.g. Pricing)"
                  className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
                />
                <input
                  value={item.href}
                  onChange={(e) => update(index, { href: e.target.value })}
                  placeholder="/path"
                  disabled={item.children.length > 0}
                  className="w-40 rounded-md border border-border bg-surface px-3 py-1.5 font-mono text-xs disabled:opacity-40"
                />
                <IconSelect value={item.icon_key} onChange={(v) => update(index, { icon_key: v })} />
                <div className="ml-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => move(index, "up")}
                    disabled={index === 0}
                    className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-background disabled:opacity-30"
                  >
                    &uarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, "down")}
                    disabled={index === items.length - 1}
                    className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-background disabled:opacity-30"
                  >
                    &darr;
                  </button>
                  <button type="button" onClick={() => removeItem(index)} className="text-xs text-red-600">
                    Remove
                  </button>
                </div>
              </div>

              {item.children.length > 0 && (
                <p className="text-xs text-muted">
                  This is a dropdown -- its own link is ignored while it has sub-items below.
                </p>
              )}

              <ul className="flex flex-col gap-2 border-l border-border pl-3">
                {item.children.map((child, childIndex) => (
                  <li key={childIndex} className="flex flex-wrap items-center gap-2">
                    <input
                      value={child.label}
                      onChange={(e) => updateChild(index, childIndex, { label: e.target.value })}
                      placeholder="Sub-item label"
                      className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
                    />
                    <input
                      value={child.href}
                      onChange={(e) => updateChild(index, childIndex, { href: e.target.value })}
                      placeholder="/path"
                      className="w-40 rounded-md border border-border bg-surface px-3 py-1.5 font-mono text-xs"
                    />
                    <IconSelect
                      value={child.icon_key}
                      onChange={(v) => updateChild(index, childIndex, { icon_key: v })}
                    />
                    <button
                      type="button"
                      onClick={() => removeChild(index, childIndex)}
                      className="text-xs text-red-600"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => addChild(index)}
                className="self-start rounded-md border border-border px-2 py-1 text-xs hover:bg-background"
              >
                + Add sub-item (makes this a dropdown)
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={addItem}
        className="self-start rounded-md border border-border px-3 py-1.5 text-sm hover:bg-background"
      >
        + Add menu item
      </button>
    </div>
  );
}
