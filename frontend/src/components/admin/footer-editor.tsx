"use client";

import { useState } from "react";

import { FooterColumn } from "@/lib/types";

type EditableLink = { label: string; href: string };
type EditableColumn = { title: string; links: EditableLink[] };

function fromColumns(columns: FooterColumn[]): EditableColumn[] {
  return columns
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((column) => ({
      title: column.title,
      links: column.links
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((link) => ({ label: link.label, href: link.href })),
    }));
}

/**
 * Builds the `columns` JSON the site-footer update action submits. Same
 * wholesale-replace-on-save shortcut as MenuItemEditor/LeadFormFieldEditor --
 * footer columns are small and admin-curated.
 */
export function FooterEditor({ defaultValue }: { defaultValue: FooterColumn[] }) {
  const [columns, setColumns] = useState<EditableColumn[]>(fromColumns(defaultValue));

  function updateColumn(index: number, patch: Partial<EditableColumn>) {
    setColumns((prev) => prev.map((col, i) => (i === index ? { ...col, ...patch } : col)));
  }

  function addColumn() {
    setColumns((prev) => [...prev, { title: "", links: [] }]);
  }

  function removeColumn(index: number) {
    setColumns((prev) => prev.filter((_, i) => i !== index));
  }

  function moveColumn(index: number, direction: "up" | "down") {
    const swapWith = direction === "up" ? index - 1 : index + 1;
    if (swapWith < 0 || swapWith >= columns.length) return;
    setColumns((prev) => {
      const next = [...prev];
      [next[index], next[swapWith]] = [next[swapWith], next[index]];
      return next;
    });
  }

  function updateLink(columnIndex: number, linkIndex: number, patch: Partial<EditableLink>) {
    setColumns((prev) =>
      prev.map((col, i) =>
        i === columnIndex
          ? { ...col, links: col.links.map((link, j) => (j === linkIndex ? { ...link, ...patch } : link)) }
          : col,
      ),
    );
  }

  function addLink(columnIndex: number) {
    setColumns((prev) =>
      prev.map((col, i) => (i === columnIndex ? { ...col, links: [...col.links, { label: "", href: "" }] } : col)),
    );
  }

  function removeLink(columnIndex: number, linkIndex: number) {
    setColumns((prev) =>
      prev.map((col, i) =>
        i === columnIndex ? { ...col, links: col.links.filter((_, j) => j !== linkIndex) } : col,
      ),
    );
  }

  const payload = columns.map((col, i) => ({
    title: col.title,
    order: i,
    links: col.links.map((link, j) => ({ label: link.label, href: link.href, order: j })),
  }));

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="columns" value={JSON.stringify(payload)} />
      {columns.length === 0 ? (
        <p className="text-sm text-muted">No footer columns yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {columns.map((column, columnIndex) => (
            <div key={columnIndex} className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm">
              <div className="flex items-center gap-2">
                <input
                  value={column.title}
                  onChange={(e) => updateColumn(columnIndex, { title: e.target.value })}
                  placeholder="Column title (e.g. Company)"
                  className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5 font-medium"
                />
                <div className="ml-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => moveColumn(columnIndex, "up")}
                    disabled={columnIndex === 0}
                    className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-background disabled:opacity-30"
                  >
                    &uarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => moveColumn(columnIndex, "down")}
                    disabled={columnIndex === columns.length - 1}
                    className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-background disabled:opacity-30"
                  >
                    &darr;
                  </button>
                  <button
                    type="button"
                    onClick={() => removeColumn(columnIndex)}
                    className="text-xs text-red-600"
                  >
                    Remove column
                  </button>
                </div>
              </div>

              <ul className="flex flex-col gap-2 border-l border-border pl-3">
                {column.links.map((link, linkIndex) => (
                  <li key={linkIndex} className="flex items-center gap-2">
                    <input
                      value={link.label}
                      onChange={(e) => updateLink(columnIndex, linkIndex, { label: e.target.value })}
                      placeholder="Link label"
                      className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
                    />
                    <input
                      value={link.href}
                      onChange={(e) => updateLink(columnIndex, linkIndex, { href: e.target.value })}
                      placeholder="/path"
                      className="w-40 rounded-md border border-border bg-surface px-3 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => removeLink(columnIndex, linkIndex)}
                      className="text-xs text-red-600"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => addLink(columnIndex)}
                className="self-start rounded-md border border-border px-2 py-1 text-xs hover:bg-background"
              >
                + Add link
              </button>
            </div>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={addColumn}
        className="self-start rounded-md border border-border px-3 py-1.5 text-sm hover:bg-background"
      >
        + Add column
      </button>
    </div>
  );
}
