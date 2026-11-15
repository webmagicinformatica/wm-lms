import Link from "next/link";

import { ChevronDownIcon, ChevronUpIcon } from "@/components/ui/icons";
import type { SortDirection } from "@/lib/admin-list-params";

/**
 * A `<th>` whose label links to the same list re-sorted by this column.
 * Server-driven (the sort lives in the URL and the backend orders the rows),
 * so it works across pages; clicking the active column flips direction.
 * Usable from both server and client components (no hooks).
 */
export function SortableHeader({
  label,
  sortKey,
  activeKey,
  activeDir,
  basePath,
  searchParams,
  defaultDir = "desc",
  className = "",
}: {
  label: string;
  sortKey: string;
  activeKey: string;
  activeDir: SortDirection;
  basePath: string;
  /** Current filters to keep; page is reset to 1 on re-sort. */
  searchParams: Record<string, string | undefined>;
  /** Direction used the first time this column is clicked. */
  defaultDir?: SortDirection;
  className?: string;
}) {
  const isActive = activeKey === sortKey;
  const nextDir: SortDirection = isActive ? (activeDir === "asc" ? "desc" : "asc") : defaultDir;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (value && key !== "page" && key !== "sort" && key !== "dir") params.set(key, value);
  }
  params.set("sort", sortKey);
  params.set("dir", nextDir);

  return (
    <th
      scope="col"
      aria-sort={isActive ? (activeDir === "asc" ? "ascending" : "descending") : "none"}
      className={className}
    >
      <Link
        href={`${basePath}?${params.toString()}`}
        className={`relative inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
          isActive ? "text-foreground" : ""
        }`}
      >
        {label}
        <span aria-hidden="true" className={isActive ? "" : "opacity-30"}>
          {isActive && activeDir === "asc" ? (
            <ChevronUpIcon className="h-3.5 w-3.5" />
          ) : (
            <ChevronDownIcon className="h-3.5 w-3.5" />
          )}
        </span>
        <span className="sr-only">
          {isActive
            ? `, sorted ${activeDir === "asc" ? "ascending" : "descending"}. Activate to sort ${nextDir === "asc" ? "ascending" : "descending"}.`
            : ", activate to sort"}
        </span>
      </Link>
    </th>
  );
}
