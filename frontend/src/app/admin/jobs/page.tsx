import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Job } from "@/lib/types";
import { LiveLink } from "@/components/admin/live-link";

export default async function AdminJobsPage() {
  await requireRole("ADMIN");
  const jobs = await apiFetch<Job[]>("/api/admin/jobs");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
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

      {jobs.length === 0 ? (
        <p className="text-sm text-muted">No job listings yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {jobs.map((job) => (
            <li
              key={job.id}
              className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4 hover:border-accent"
            >
              <Link href={`/admin/jobs/${job.id}/edit`} className="flex flex-col gap-1">
                <span className="font-medium">
                  {job.title} <span className="font-normal text-muted">· {job.company_name}</span>
                </span>
                <span className="flex items-center gap-3 text-xs text-muted">
                  <span>{job.employment_type.replace("_", " ")}</span>
                  <span>{job.status}</span>
                </span>
              </Link>
              {job.status === "PUBLISHED" && <LiveLink href={`/jobs/${job.slug}`} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
