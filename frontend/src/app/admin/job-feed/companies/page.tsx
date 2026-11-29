import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import type { FeedSettings, FeedSource } from "@/lib/job-feed";
import { AdminPageTabs, CAREERS_TABS } from "@/components/admin/admin-page-tabs";
import { JobFeedCompanies } from "@/components/admin/job-feed/companies";

export default async function JobFeedCompaniesPage() {
  await requireRole("ADMIN");
  // Settings first: on a fresh install it adds the starter companies.
  await apiFetch<FeedSettings>("/api/admin/job-feed/settings");
  const sources = await apiFetch<FeedSource[]>("/api/admin/job-feed/sources");

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <AdminPageTabs tabs={CAREERS_TABS} />
      <div className="max-w-3xl">
        <h1 className="text-xl font-semibold">Companies</h1>
        <p className="mt-1 text-sm text-muted">
          The companies whose careers pages are read every morning. Each one publishes its open roles through its job board
          provider (Greenhouse, Lever, Ashby, SmartRecruiters or Workable); type a company name and press{" "}
          <strong>Find board</strong>{" "}to detect it, or open the company&apos;s careers page and copy the name from the job
          board address (for example <code>boards.greenhouse.io/<strong>stripe</strong></code> or{" "}
          <code>jobs.lever.co/<strong>meesho</strong></code>). Pause a company to stop reading it without losing its history.
        </p>
      </div>
      <JobFeedCompanies sources={sources} />
    </main>
  );
}
