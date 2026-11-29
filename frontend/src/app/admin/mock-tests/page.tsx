import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import type { MockPackAdmin } from "@/lib/mock-tests";
import { AdminPageTabs, LEARNING_PATHS_TABS } from "@/components/admin/admin-page-tabs";
import { MockPackRow } from "@/components/admin/mock-pack-row";

export default async function AdminMockTestsPage() {
  await requireRole("ADMIN");
  const packs = await apiFetch<MockPackAdmin[]>("/api/admin/mock-tests");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={LEARNING_PATHS_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Mock Tests</h1>
        <p className="text-sm text-muted">
          Timed practice exams sold per certification. Question banks are loaded with the{" "}
          <code>import_mock_tests</code> script (format in docs/mock-tests.md); set the price and visibility here.
        </p>
      </div>
      {packs.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface p-6 text-sm text-muted">No mock-test packs imported yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Certification</th>
                <th className="px-4 py-3">Exams</th>
                <th className="px-4 py-3">Questions</th>
                <th className="px-4 py-3">Buyers</th>
                <th className="px-4 py-3">Price (₹)</th>
                <th className="px-4 py-3">Live</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {packs.map((p) => (
                <MockPackRow key={p.id} pack={p}>
                  <Link href={`/mock-tests/${p.certification_slug}`} target="_blank" className="font-medium text-foreground hover:text-accent">
                    {p.certification_title}
                  </Link>
                  <span className="block text-xs text-muted">{p.exam_code}</span>
                </MockPackRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
