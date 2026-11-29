import Link from "next/link";
import type { Metadata } from "next";

import { requirePlanFeature } from "@/lib/access";
import { apiFetch } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { Category, EmploymentType, JobListResponse, WorkMode } from "@/lib/types";
import { JobListRow } from "@/components/jobs/job-list-row";
import { RelatedCourses } from "@/components/jobs/related-courses";
import { Pagination } from "@/components/admin/pagination";
import { BriefcaseIcon, SearchIcon, TrophyIcon } from "@/components/ui/icons";

// Gated behind requirePlanFeature() -- see jobs/[slug]/page.tsx for why this
// is noindex rather than full metadata.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "FREELANCE", label: "Freelance" },
];

const WORK_MODES: { value: WorkMode; label: string }[] = [
  { value: "REMOTE", label: "Remote" },
  { value: "HYBRID", label: "Hybrid" },
  { value: "ONSITE", label: "Onsite" },
];

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    location?: string;
    employment_type?: string;
    work_mode?: string;
    category_id?: string;
    page?: string;
  }>;
}) {
  await requirePlanFeature("job_board", "/jobs/locked");
  const session = await getOptionalSession();
  const { q, location, employment_type, work_mode, category_id, page: pageParam } =
    await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (location) params.set("location", location);
  if (employment_type) params.set("employment_type", employment_type);
  if (work_mode) params.set("work_mode", work_mode);
  if (category_id) params.set("category_id", category_id);
  params.set("page", String(page));

  const [{ items: jobs, total, page_size: pageSize }, categories] = await Promise.all([
    apiFetch<JobListResponse>(`/api/jobs?${params.toString()}`),
    apiFetch<Category[]>("/api/catalog/categories"),
  ]);

  const hasFilters = !!(q || location || employment_type || work_mode || category_id);

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-7 sm:py-12">
          <span className="flex w-fit items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            <TrophyIcon className="h-3.5 w-3.5" />
            Premium perk
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Job Opportunities
          </h1>
          <p className="max-w-2xl text-muted">
            Openings from companies&apos; own career pages, checked by our team. Keep your{" "}
            <a href="/student/profile" className="font-medium text-accent hover:text-accent-hover">
              profile
            </a>{" "}
            up to date so recruiters can find you.
          </p>

          <form method="get" className="mt-4 flex flex-col gap-3">
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-3 shadow-sm sm:flex-row">
              <div className="flex flex-1 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2">
                <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
                <input
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder="Job title or keyword"
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
              <div className="flex flex-1 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2">
                <BriefcaseIcon className="h-4 w-4 shrink-0 text-muted" />
                <input
                  name="location"
                  defaultValue={location ?? ""}
                  placeholder="Location"
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-md bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                Search Jobs
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-sm">
              <select
                name="category_id"
                defaultValue={category_id ?? ""}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs"
              >
                <option value="">All Departments</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                name="employment_type"
                defaultValue={employment_type ?? ""}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs"
              >
                <option value="">All Employment Types</option>
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select
                name="work_mode"
                defaultValue={work_mode ?? ""}
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs"
              >
                <option value="">All Work Modes</option>
                {WORK_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-surface"
              >
                Apply filters
              </button>
              {hasFilters && (
                <Link href="/jobs" className="text-xs font-medium text-accent hover:underline">
                  Clear all
                </Link>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-6 py-10 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">
            {total} open position{total === 1 ? "" : "s"}
          </p>

          {jobs.length === 0 ? (
            <p className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
              No jobs match these filters right now — try broadening your search.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {jobs.map((job) => (
                <JobListRow key={job.id} job={job} isLoggedIn={!!session} />
              ))}
            </div>
          )}

          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            basePath="/jobs"
            searchParams={{ q, location, employment_type, work_mode, category_id }}
          />
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:h-fit">
          <RelatedCourses categoryId={category_id} />
        </aside>
      </div>
    </main>
  );
}
