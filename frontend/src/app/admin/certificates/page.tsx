import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CertificateAdmin } from "@/lib/types";
import { AdminCertificatesTable } from "@/components/admin/admin-certificates-table";
import { AdminPageTabs, REFERENCE_DATA_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminCertificatesPage() {
  await requireRole("ADMIN");
  const certificates = await apiFetch<CertificateAdmin[]>("/api/admin/certificates");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={REFERENCE_DATA_TABS} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Certificates</h1>
          <p className="text-sm text-muted">
            {certificates.length} issued — awarded automatically on course/program completion
          </p>
        </div>
        <Link
          href="/admin/certificates/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          Issue Certificate
        </Link>
      </div>

      {certificates.length === 0 ? (
        <p className="text-sm text-muted">No certificates issued yet.</p>
      ) : (
        <AdminCertificatesTable certificates={certificates} />
      )}
    </main>
  );
}
