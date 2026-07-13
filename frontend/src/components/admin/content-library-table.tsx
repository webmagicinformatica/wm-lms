"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import {
  bulkDeleteContentAction,
  type ContentKind,
} from "@/app/instructor/content/actions";
import { PencilIcon, SearchIcon } from "@/components/ui/icons";

export type ContentRow = {
  id: string;
  kind: ContentKind;
  title: string;
  meta: string;
  attachmentCount: number;
  attachmentNoun: string;
  editHref: string;
};

const KIND_LABELS: Record<ContentKind, string> = {
  LESSON: "Lesson",
  LAB: "Lab",
  QUIZ: "Quiz",
};

export function ContentLibraryTable({ items }: { items: ContentRow[] }) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<"" | ContentKind>("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (kind && item.kind !== kind) return false;
      if (q && !item.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, search, kind]);

  const allFilteredSelected = filtered.length > 0 && filtered.every((item) => selected.has(item.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filtered.forEach((item) => next.delete(item.id));
      } else {
        filtered.forEach((item) => next.add(item.id));
      }
      return next;
    });
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function runBulkDelete() {
    if (!window.confirm(`Delete ${selected.size} item(s)? This cannot be undone.`)) return;
    const targets = items.filter((item) => selected.has(item.id)).map(({ id, kind }) => ({ id, kind }));
    startTransition(async () => {
      const result = await bulkDeleteContentAction(targets);
      setMessage(
        result.failed > 0
          ? `Deleted: ${result.succeeded} succeeded, ${result.failed} failed (probably still attached somewhere — detach first).`
          : `Deleted ${result.succeeded} item${result.succeeded === 1 ? "" : "s"}.`,
      );
      setSelected(new Set());
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title…"
            className="w-full rounded-md border border-border bg-surface py-2 pl-8 pr-3 text-sm"
          />
        </div>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as ContentKind | "")}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All content types</option>
          {(Object.keys(KIND_LABELS) as ContentKind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABELS[k]}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted">
          {filtered.length} of {items.length}
        </span>
      </div>

      {message && (
        <div className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted">{message}</div>
      )}

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-accent/30 bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <button
            type="button"
            disabled={isPending}
            onClick={runBulkDelete}
            className="rounded-md border border-red-300 px-2.5 py-1 text-red-600 hover:bg-red-500/10 disabled:opacity-50"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ml-auto text-muted hover:text-foreground"
          >
            Clear selection
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-sm text-muted">No content matches these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface">
                <th className="w-8 py-2 pl-3">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-border"
                    aria-label="Select all"
                  />
                </th>
                <th className="py-2 pr-3">Title</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Details</th>
                <th className="py-2 pr-3">Used in</th>
                <th className="py-2 pr-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="py-2 pl-3">
                    <input
                      type="checkbox"
                      checked={selected.has(item.id)}
                      onChange={() => toggleOne(item.id)}
                      className="h-4 w-4 rounded border-border"
                      aria-label={`Select ${item.title}`}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <Link href={item.editHref} className="font-medium text-foreground hover:text-accent">
                      {item.title}
                    </Link>
                  </td>
                  <td className="py-2 pr-3">
                    <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                      {KIND_LABELS[item.kind]}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-xs text-muted">{item.meta}</td>
                  <td className="py-2 pr-3 text-muted">
                    {item.attachmentCount} {item.attachmentNoun}
                    {item.attachmentCount === 1 ? "" : "s"}
                  </td>
                  <td className="py-2 pr-3">
                    <Link
                      href={item.editHref}
                      aria-label={`Edit ${item.title}`}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
                    >
                      <PencilIcon />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
