import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AdvisorEnquiry } from "@/lib/types";
import { AdminPageTabs, BOOKINGS_TABS } from "@/components/admin/admin-page-tabs";
import { AdvisorEnquiriesTable } from "@/components/admin/advisor-enquiries-table";

export default async function AdvisorEnquiriesPage() {
  await requireRole("ADMIN");
  const enquiries = await apiFetch<AdvisorEnquiry[]>("/api/admin/advisor-enquiries");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={BOOKINGS_TABS} />

      <div>
        <h1 className="text-2xl font-semibold">Talk to Advisor — Enquiries</h1>
        <p className="text-sm text-muted">{enquiries.length} total booking(s). Track follow-up here.</p>
      </div>

      <AdvisorEnquiriesTable enquiries={enquiries} />
    </main>
  );
}
