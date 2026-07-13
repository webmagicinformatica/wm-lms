import Link from "next/link";

export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  searchParams,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  searchParams: Record<string, string | undefined>;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  function hrefFor(targetPage: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value) params.set(key, value);
    }
    params.set("page", String(targetPage));
    return `${basePath}?${params.toString()}`;
  }

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-muted">
        Showing {from}–{to} of {total}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Link
            href={hrefFor(page - 1)}
            aria-disabled={!hasPrev}
            tabIndex={hasPrev ? undefined : -1}
            className={`rounded-md border border-border px-3 py-1.5 ${
              hasPrev ? "hover:bg-background" : "pointer-events-none opacity-40"
            }`}
          >
            Previous
          </Link>
          <span className="px-2 text-muted">
            Page {page} of {totalPages}
          </span>
          <Link
            href={hrefFor(page + 1)}
            aria-disabled={!hasNext}
            tabIndex={hasNext ? undefined : -1}
            className={`rounded-md border border-border px-3 py-1.5 ${
              hasNext ? "hover:bg-background" : "pointer-events-none opacity-40"
            }`}
          >
            Next
          </Link>
        </div>

        <form action={basePath} className="flex items-center gap-1.5">
          {Object.entries(searchParams).map(
            ([key, value]) => value && <input key={key} type="hidden" name={key} value={value} />,
          )}
          <label htmlFor="pagination-jump" className="text-muted">
            Go to
          </label>
          <input
            id="pagination-jump"
            type="number"
            name="page"
            min={1}
            max={totalPages}
            defaultValue={page}
            className="w-16 rounded-md border border-border bg-surface px-2 py-1.5 text-sm"
          />
          <button type="submit" className="rounded-md border border-border px-3 py-1.5 hover:bg-background">
            Go
          </button>
        </form>
      </div>
    </div>
  );
}
