import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LeadFormPage, LeadSubmissionPage } from "@/lib/types";
import { AdminPageTabs, BOOKINGS_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import { DownloadIcon } from "@/components/ui/icons";
import { buildQuery } from "@/lib/admin-list-params";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;
const BASE_PATH = "/admin/lead-forms/submissions";

export default async function AdminLeadSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    lead_form_id?: string;
    classroom_id?: string;
    page?: string;
    page_size?: string;
  }>;
}) {
  await requireRole("ADMIN");
  const {
    q,
    lead_form_id,
    classroom_id,
    page: pageParam,
    page_size: pageSizeParam,
  } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (lead_form_id) query.set("lead_form_id", lead_form_id);
  if (classroom_id) query.set("classroom_id", classroom_id);
  query.set("page", String(page));
  query.set("page_size", String(pageSize));

  const [{ items: submissions, total }, { items: leadForms }] = await Promise.all([
    apiFetch<LeadSubmissionPage>(`/api/admin/lead-submissions?${query.toString()}`),
    apiFetch<LeadFormPage>("/api/admin/lead-forms?page_size=200"),
  ]);
  const formNames = new Map(leadForms.map((f) => [f.id, f.name]));

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-8">
      <div>
        <h1 className="text-xl font-semibold">Lead Capture</h1>
        <p className="mt-1 text-sm text-muted">
          Everyone who filled a lead-capture form to download a classroom brochure/content file.
        </p>
      </div>

      <AdminPageTabs tabs={BOOKINGS_TABS} />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <form className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Search
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="Any submitted field value"
              className="w-64 rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Lead Form
            <select
              name="lead_form_id"
              defaultValue={lead_form_id ?? ""}
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">All</option>
              {leadForms.map((form) => (
                <option key={form.id} value={form.id}>
                  {form.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
          >
            Filter
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-3">
          <PageSizeSelect
            pageSize={pageSize}
            basePath={BASE_PATH}
            searchParams={{ q, lead_form_id, classroom_id }}
          />
          <a
            href={`${BASE_PATH}/export${buildQuery({ q, lead_form_id, classroom_id })}`}
            download
            className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
          >
            <DownloadIcon className="h-4 w-4" />
            Download CSV
          </a>
        </div>
      </div>

      {submissions.length === 0 ? (
        <p className="text-sm text-muted">No submissions match these filters.</p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {submissions.map((submission) => (
              <li
                key={submission.id}
                className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {formNames.get(submission.lead_form_id) ?? "Unknown form"}
                  </span>
                  <span className="text-xs text-muted">
                    {new Date(submission.created_at).toLocaleString()}
                  </span>
                </div>
                <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs">
                  {Object.entries(submission.data).map(([key, value]) => (
                    <div key={key} className="flex gap-1">
                      <dt className="font-medium text-muted">{key}:</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>

          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            basePath={BASE_PATH}
            searchParams={{ q, lead_form_id, classroom_id, page_size: String(pageSize) }}
          />
        </>
      )}
    </main>
  );
}
