import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Job, Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { AdminJobsTable } from "@/components/admin/admin-jobs-table";
import { AdminPageTabs, CAREERS_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { page, pageSize } = parsePageParams(await searchParams);
  const { items: jobs, total } = await apiFetch<Paginated<Job>>(
    `/api/admin/jobs/paged?page=${page}&page_size=${pageSize}`,
  );

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={CAREERS_TABS} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Job Opportunities</h1>
          <p className="text-sm text-muted">{total} total</p>
        </div>
        <Link
          href="/admin/jobs/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Job
        </Link>
      </div>

      {total === 0 ? (
        <p className="text-sm text-muted">No job listings yet.</p>
      ) : (
        <AdminJobsTable key={`${page}-${pageSize}`} jobs={jobs} />
      )}
      <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/jobs" />
    </main>
  );
}
