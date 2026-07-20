import type { Metadata } from "next";
import Link from "next/link";

import { requirePremiumAccess } from "@/lib/access";
import { apiFetch } from "@/lib/api-client";
import { Job } from "@/lib/types";
import { CategoryBadge } from "@/components/ui/category-badge";

// Gated behind requirePremiumAccess() -- see jobs/[slug]/page.tsx for why
// this is noindex rather than full metadata.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function JobsPage() {
  await requirePremiumAccess();
  const jobs = await apiFetch<Job[]>("/api/jobs");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Job Opportunities</h1>
        <p className="text-sm text-muted">Exclusive listings for Premium subscribers.</p>
      </div>

      {jobs.length === 0 ? (
        <p className="text-sm text-muted">No job listings right now — check back soon.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link
                href={`/jobs/${job.slug}`}
                className="flex flex-col gap-1 rounded-md border border-border bg-surface p-4 hover:border-accent"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-muted">
                    {job.employment_type.replace("_", " ")}
                  </span>
                  <CategoryBadge category={job.category} />
                </div>
                <span className="font-medium">{job.title}</span>
                <span className="text-sm text-muted">
                  {job.company_name}
                  {job.location ? ` · ${job.location}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
