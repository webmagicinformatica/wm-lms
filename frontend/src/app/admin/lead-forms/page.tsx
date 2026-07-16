import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LeadFormPage } from "@/lib/types";
import { AdminPageTabs, BOOKINGS_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;
const BASE_PATH = "/admin/lead-forms";

export default async function AdminLeadFormsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { q, page: pageParam, page_size: pageSizeParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  query.set("page", String(page));
  query.set("page_size", String(pageSize));

  const { items: leadForms, total } = await apiFetch<LeadFormPage>(
    `/api/admin/lead-forms?${query.toString()}`,
  );

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Lead Capture</h1>
          <p className="mt-1 text-sm text-muted">
            Reusable lead-capture forms -- attach one to a classroom (from its Lead Form tab) to
            gate the brochure/content download behind it.
          </p>
        </div>
        <Link
          href="/admin/lead-forms/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Lead Form
        </Link>
      </div>

      <AdminPageTabs tabs={BOOKINGS_TABS} />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <form className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Search
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="Form name"
              className="w-64 rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
          >
            Filter
          </button>
        </form>
        <PageSizeSelect pageSize={pageSize} basePath={BASE_PATH} searchParams={{ q }} />
      </div>

      {leadForms.length === 0 ? (
        <p className="text-sm text-muted">No lead forms match these filters.</p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {leadForms.map((form) => (
              <li key={form.id}>
                <Link
                  href={`/admin/lead-forms/${form.id}/edit`}
                  className="flex items-center justify-between rounded-md border border-border bg-surface px-4 py-3 text-sm hover:border-accent"
                >
                  <span className="font-medium">{form.name}</span>
                  <span className="text-xs text-muted">{form.fields.length} field(s)</span>
                </Link>
              </li>
            ))}
          </ul>

          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            basePath={BASE_PATH}
            searchParams={{ q, page_size: String(pageSize) }}
          />
        </>
      )}
    </main>
  );
}
