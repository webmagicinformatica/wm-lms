import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CommunityReport, CommunityReportStatus } from "@/lib/types";
import { AdminCommunityReportsTable } from "@/components/admin/admin-community-reports-table";

const STATUS_TABS: { label: string; value: CommunityReportStatus }[] = [
  { label: "Pending", value: "PENDING" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Dismissed", value: "DISMISSED" },
];

export default async function AdminCommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireRole("ADMIN");
  const { status } = await searchParams;
  const activeStatus: CommunityReportStatus = STATUS_TABS.some((t) => t.value === status)
    ? (status as CommunityReportStatus)
    : "PENDING";

  const reports = await apiFetch<CommunityReport[]>(
    `/api/admin/community/reports?status=${activeStatus}&limit=100`,
  );

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Community Reports</h1>
          <p className="text-sm text-muted">
            {reports.length} {activeStatus.toLowerCase()}
          </p>
        </div>
        <Link
          href="/admin/community/posts"
          className="rounded-md border border-border px-3 py-2 text-sm hover:bg-surface"
        >
          Browse all posts
        </Link>
      </div>

      <div className="flex w-fit gap-1 rounded-md border border-border bg-surface p-1">
        {STATUS_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/community?status=${tab.value}`}
            className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              activeStatus === tab.value
                ? "bg-accent text-accent-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <AdminCommunityReportsTable reports={reports} status={activeStatus} />
    </main>
  );
}
