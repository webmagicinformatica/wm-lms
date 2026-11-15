import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CandidateListResponse } from "@/lib/types";
import { buildQuery, parsePageParams, parseSort } from "@/lib/admin-list-params";
import { DownloadIcon } from "@/components/ui/icons";
import { StatTile } from "@/components/admin/stat-tile";
import { AdminPageTabs, CAREERS_TABS } from "@/components/admin/admin-page-tabs";
import { AdminCandidatesTable } from "@/components/admin/admin-candidates-table";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";

const BASE_PATH = "/admin/candidates";
const SORT_KEYS = ["updated", "name"] as const;

export default async function AdminCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; skill?: string; sort?: string; dir?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { q, skill } = params;
  const { page, pageSize } = parsePageParams(params);
  const sort = parseSort(params, SORT_KEYS, { key: "updated", dir: "desc" });

  const { items: candidates, total, summary } = await apiFetch<CandidateListResponse>(
    `/api/admin/candidates/paged${buildQuery({ q, skill, sort: sort.key, dir: sort.dir, page, page_size: pageSize })}`,
  );

  const urlState: Record<string, string | undefined> = {
    q,
    skill,
    sort: sort.key === "updated" && sort.dir === "desc" ? undefined : sort.key,
    dir: sort.key === "updated" && sort.dir === "desc" ? undefined : sort.dir,
    page_size: pageSize === 25 ? undefined : String(pageSize),
  };

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <AdminPageTabs tabs={CAREERS_TABS} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-semibold">Candidates</h1>
        <a
          href={`${BASE_PATH}/export${buildQuery({ q, skill })}`}
          download
          className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:bg-surface"
        >
          <DownloadIcon className="h-4 w-4" />
          Download CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-4">
        <StatTile label="Total profiles" value={String(summary.total_profiles)} />
        <StatTile label="With CV uploaded" value={String(summary.with_cv)} />
        <StatTile label="Currently Premium" value={String(summary.premium)} />
      </div>

      <form className="flex flex-wrap gap-3" method="get">
        {urlState.page_size && <input type="hidden" name="page_size" value={urlState.page_size} />}
        <input
          name="q"
          defaultValue={q ?? ""}
          aria-label="Search candidates"
          placeholder="Search name, email, headline"
          className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        />
        <input
          name="skill"
          defaultValue={skill ?? ""}
          aria-label="Filter by skill"
          placeholder="Filter by skill"
          className="w-48 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-md border border-border px-3 py-2 text-sm hover:bg-surface">
          Filter
        </button>
      </form>

      {candidates.length === 0 ? (
        <p className="text-sm text-muted">No matching candidate profiles.</p>
      ) : (
        <AdminCandidatesTable candidates={candidates} sort={sort} basePath={BASE_PATH} searchParams={urlState} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageSizeSelect pageSize={pageSize} basePath={BASE_PATH} searchParams={urlState} />
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          basePath={BASE_PATH}
          searchParams={{ ...urlState, page_size: String(pageSize) }}
        />
      </div>
    </main>
  );
}
