import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import type { FeedSettings } from "@/lib/job-feed";
import { AdminPageTabs, CAREERS_TABS } from "@/components/admin/admin-page-tabs";
import { JobFeedSettingsForm } from "@/components/admin/job-feed/settings-form";

export default async function JobFeedSettingsPage() {
  await requireRole("ADMIN");
  const s = await apiFetch<FeedSettings>("/api/admin/job-feed/settings");
  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <AdminPageTabs tabs={CAREERS_TABS} />
      <div className="max-w-3xl">
        <h1 className="text-xl font-semibold">Job feed settings</h1>
        <p className="mt-1 text-sm text-muted">
          Which roles the daily fetch keeps before the AI reads them. Changes apply from the next fetch; roles already found
          stay where they are.
        </p>
      </div>
      <JobFeedSettingsForm initial={s} />
    </main>
  );
}
