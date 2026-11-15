import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";

/**
 * Rows-per-page + "Showing a–b of N" / Previous / Next under a paginated
 * admin table. `searchParams` is the page's other URL state (filters, sort)
 * so changing page or page size keeps it.
 */
export function AdminListFooter({
  page,
  pageSize,
  total,
  basePath,
  searchParams = {},
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  searchParams?: Record<string, string | undefined>;
}) {
  if (total === 0) return null;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <PageSizeSelect pageSize={pageSize} basePath={basePath} searchParams={searchParams} />
      {totalPages > 1 || page > totalPages ? (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          basePath={basePath}
          searchParams={{ ...searchParams, page_size: String(pageSize) }}
        />
      ) : (
        <span className="text-sm text-muted">
          Showing all {total}
        </span>
      )}
    </div>
  );
}
