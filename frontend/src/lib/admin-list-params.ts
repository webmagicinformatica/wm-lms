/**
 * URL-param parsing shared by the paginated / sortable admin tables.
 * Server pages read `?page=&page_size=&sort=&dir=` and forward them to the
 * backend's page/page_size/sort/dir query params.
 */

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 25;

export type SortDirection = "asc" | "desc";

export type SortState<K extends string> = { key: K; dir: SortDirection };

export function parsePageParams(params: { page?: string; page_size?: string }) {
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const requested = Number(params.page_size);
  const pageSize = (PAGE_SIZE_OPTIONS as readonly number[]).includes(requested) ? requested : DEFAULT_PAGE_SIZE;
  return { page, pageSize };
}

/** Whitelists `sort` against the table's sortable columns; anything else falls back to the default. */
export function parseSort<K extends string>(
  params: { sort?: string; dir?: string },
  allowed: readonly K[],
  fallback: SortState<K>,
): SortState<K> {
  const key = (allowed as readonly string[]).includes(params.sort ?? "") ? (params.sort as K) : fallback.key;
  const dir: SortDirection = params.dir === "asc" || params.dir === "desc" ? params.dir : fallback.dir;
  return { key, dir };
}

/** Builds `?a=1&b=2`, dropping empty values. Returns "" when nothing is set. */
export function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  }
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}
