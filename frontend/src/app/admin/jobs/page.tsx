import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Job } from "@/lib/types";
import { AdminJobsTable } from "@/components/admin/admin-jobs-table";
import { AdminPageTabs, CAREERS_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminJobsPage() {
  await requireRole("ADMIN");
  const jobs = await apiFetch<Job[]>("/api/admin/jobs");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={CAREERS_TABS} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Job Opportunities</h1>
          <p className="text-sm text-muted">{jobs.length} total</p>
        </div>
        <Link
          href="/admin/jobs/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Job
        </Link>
      </div>

      {jobs.length === 0 ? <p className="text-sm text-muted">No job listings yet.</p> : <AdminJobsTable jobs={jobs} />}
    </main>
  );
}
