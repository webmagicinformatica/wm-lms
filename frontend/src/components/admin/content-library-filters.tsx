"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import type { ContentKind } from "@/app/instructor/content/actions";
import { SearchIcon } from "@/components/ui/icons";

const KIND_LABELS: Record<ContentKind, string> = {
  LESSON: "Lesson",
  LAB: "Lab",
  QUIZ: "Quiz",
};

/**
 * Search + content-type filter for the Content Library, URL-driven like
 * Pagination/PageSizeSelect on this page -- filtering has to happen
 * server-side (before the page is sliced for pagination), otherwise
 * selecting "Lab"/"Quiz" only ever searches whatever rows already landed on
 * the current page and can come back empty even when matches exist on
 * another page.
 */
export function ContentLibraryFilters({
  q,
  kind,
  basePath,
  searchParams,
}: {
  q: string;
  kind: "" | ContentKind;
  basePath: string;
  searchParams: Record<string, string | undefined>;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(q);

  function pushParams(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...searchParams, ...overrides })) {
      if (value) params.set(key, value);
    }
    params.set("page", "1");
    router.push(`${basePath}?${params.toString()}`);
  }

  useEffect(() => {
    if (search === q) return;
    const handle = setTimeout(() => pushParams({ q: search || undefined }), 300);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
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
        onChange={(e) => pushParams({ kind: e.target.value || undefined })}
        className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
      >
        <option value="">All content types</option>
        {(Object.keys(KIND_LABELS) as ContentKind[]).map((k) => (
          <option key={k} value={k}>
            {KIND_LABELS[k]}
          </option>
        ))}
      </select>
    </div>
  );
}
