import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Certification, CertificationDetail } from "@/lib/types";
import { AdminCertificationsTable, CertificationRow } from "@/components/admin/admin-certifications-table";
import { AdminPageTabs, LEARNING_PATHS_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminCertificationsPage() {
  await requireRole("ADMIN");
  const certifications = await apiFetch<Certification[]>("/api/admin/certifications");

  const courseCounts = await Promise.all(
    certifications.map((certification) =>
      apiFetch<CertificationDetail>(`/api/admin/certifications/${certification.id}`).then(
        (detail) => detail.items.length,
      ),
    ),
  );

  const rows: CertificationRow[] = certifications.map((certification, i) => ({
    ...certification,
    courseCount: courseCounts[i],
  }));

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={LEARNING_PATHS_TABS} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Certifications</h1>
          <p className="text-sm text-muted">{certifications.length} total</p>
        </div>
        <Link
          href="/admin/certifications/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Certification
        </Link>
      </div>

      {certifications.length === 0 ? (
        <p className="text-sm text-muted">No certifications yet.</p>
      ) : (
        <AdminCertificationsTable certifications={rows} />
      )}
    </main>
  );
}
