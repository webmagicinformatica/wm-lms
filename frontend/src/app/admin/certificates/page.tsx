import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CertificateAdmin, Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { AdminCertificatesTable } from "@/components/admin/admin-certificates-table";
import { AdminPageTabs, REFERENCE_DATA_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminCertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { page, pageSize } = parsePageParams(await searchParams);
  const { items: certificates, total } = await apiFetch<Paginated<CertificateAdmin>>(
    `/api/admin/certificates?page=${page}&page_size=${pageSize}`,
  );

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={REFERENCE_DATA_TABS} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Certificates</h1>
          <p className="text-sm text-muted">
            {total} issued — awarded automatically on course/program completion
          </p>
        </div>
        <Link
          href="/admin/certificates/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          Issue Certificate
        </Link>
      </div>

      {total === 0 ? (
        <p className="text-sm text-muted">No certificates issued yet.</p>
      ) : (
        <AdminCertificatesTable key={`${page}-${pageSize}`} certificates={certificates} />
      )}
      <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/certificates" />
    </main>
  );
}
