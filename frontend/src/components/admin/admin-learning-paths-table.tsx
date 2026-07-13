"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import {
  bulkDeleteLearningPathsAction,
  bulkSetLearningPathStatusAction,
} from "@/app/admin/learning-paths/actions";
import { CuratedListStatus, LearningPath, LearningPathKind } from "@/lib/types";
import { LiveLink } from "@/components/admin/live-link";
import { PencilIcon, SearchIcon } from "@/components/ui/icons";

export type LearningPathRow = LearningPath & {
  courseCount: number;
};

const STATUS_OPTIONS: CuratedListStatus[] = ["DRAFT", "PUBLISHED"];
const KIND_OPTIONS: LearningPathKind[] = ["TECHNOLOGY", "CAREER_TRACK"];
const KIND_LABELS: Record<LearningPathKind, string> = { TECHNOLOGY: "Technology", CAREER_TRACK: "Career Track" };

export function AdminLearningPathsTable({ paths }: { paths: LearningPathRow[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | CuratedListStatus>("");
  const [kind, setKind] = useState<"" | LearningPathKind>("");
  const [categoryId, setCategoryId] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of paths) {
      if (p.category) map.set(p.category.id, p.category.name);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [paths]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return paths.filter((p) => {
      if (status && p.status !== status) return false;
      if (kind && p.kind !== kind) return false;
      if (categoryId && p.category?.id !== categoryId) return false;
      if (q) {
        const haystack = [p.title, p.category?.name, ...p.tags.map((t) => t.name)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [paths, search, status, kind, categoryId]);

  const allFilteredSelected = filtered.length > 0 && filtered.every((p) => selected.has(p.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filtered.forEach((p) => next.delete(p.id));
      } else {
        filtered.forEach((p) => next.add(p.id));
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

  function runBulk(action: () => Promise<{ succeeded: number; failed: number }>, verb: string) {
    startTransition(async () => {
      const result = await action();
      setMessage(
        result.failed > 0
          ? `${verb}: ${result.succeeded} succeeded, ${result.failed} failed.`
          : `${verb} ${result.succeeded} learning path${result.succeeded === 1 ? "" : "s"}.`,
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
            placeholder="Search title, category, tags…"
            className="w-full rounded-md border border-border bg-surface py-2 pl-8 pr-3 text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as CuratedListStatus | "")}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as LearningPathKind | "")}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All kinds</option>
          {KIND_OPTIONS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABELS[k]}
            </option>
          ))}
        </select>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {categories.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted">
          {filtered.length} of {paths.length}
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
            onClick={() =>
              runBulk(() => bulkSetLearningPathStatusAction(Array.from(selected), "PUBLISHED"), "Published")
            }
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Publish
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              runBulk(() => bulkSetLearningPathStatusAction(Array.from(selected), "DRAFT"), "Unpublished")
            }
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Unpublish
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              if (!window.confirm(`Delete ${selected.size} learning path(s)? This cannot be undone.`)) return;
              runBulk(() => bulkDeleteLearningPathsAction(Array.from(selected)), "Deleted");
            }}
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
        <p className="text-sm text-muted">No learning paths match these filters.</p>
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
                <th className="py-2 pr-3">Learning path</th>
                <th className="py-2 pr-3">Kind</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Courses</th>
                <th className="py-2 pr-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((path) => (
                <tr key={path.id} className="border-b border-border last:border-0 hover:bg-surface">
                  <td className="py-2 pl-3">
                    <input
                      type="checkbox"
                      checked={selected.has(path.id)}
                      onChange={() => toggleOne(path.id)}
                      className="h-4 w-4 rounded border-border"
                      aria-label={`Select ${path.title}`}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <Link href={`/admin/learning-paths/${path.id}/edit`} className="flex min-w-0 items-center gap-2">
                      {path.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={path.thumbnail_url} alt="" className="h-8 w-12 shrink-0 rounded object-cover" />
                      ) : (
                        <span className="h-8 w-12 shrink-0 rounded bg-background" />
                      )}
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-foreground">{path.title}</span>
                        {path.tags.length > 0 && (
                          <span className="block truncate text-xs text-muted">
                            {path.tags.map((t) => t.name).join(", ")}
                          </span>
                        )}
                      </span>
                    </Link>
                  </td>
                  <td className="py-2 pr-3">
                    <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted">
                      {KIND_LABELS[path.kind]}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-muted">{path.category?.name ?? "—"}</td>
                  <td className="py-2 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        path.status === "PUBLISHED"
                          ? "bg-green-500/10 text-green-700 dark:text-green-400"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {path.status}
                    </span>
                  </td>
                  <td className="py-2 pr-3">{path.courseCount}</td>
                  <td className="py-2 pr-3">
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/admin/learning-paths/${path.id}/edit`}
                        aria-label="Edit learning path"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
                      >
                        <PencilIcon />
                      </Link>
                      {path.status === "PUBLISHED" && <LiveLink href={`/learning-paths/${path.slug}`} />}
                    </div>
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
