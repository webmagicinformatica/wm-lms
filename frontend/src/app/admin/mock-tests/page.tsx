import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import type { MockPackAdmin } from "@/lib/mock-tests";
import { MockPackRow } from "@/components/admin/mock-pack-row";
import { ImportPackForm } from "@/components/admin/mock-tests/import-pack-form";

export default async function AdminMockTestsPage() {
  await requireRole("ADMIN");
  const packs = await apiFetch<MockPackAdmin[]>("/api/admin/mock-tests");
  const questions = packs.reduce((n, p) => n + p.question_count, 0);
  const premium = packs[0]?.premium_enabled ?? false;

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <div>
        <h1 className="text-xl font-semibold">Mock Tests</h1>
        <p className="text-sm text-muted">
          Timed practice exams per certification: {packs.length} pack{packs.length === 1 ? "" : "s"}, {questions} questions.
          {premium
            ? " Every pack is included in Premium; signed-in learners also get a free 15-question readiness check per pack. A pack switched to \"Sold alone\" can also be bought on its own at its price (Premium stays the main offer). Buyers keep their pack for good."
            : " Sold per certification while Premium is switched off; Premium members get every pack."}{" "}
          Open a pack to see and edit its questions, attempts and buyers.
        </p>
      </div>
      {packs.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface p-6 text-sm text-muted">No mock-test packs yet. Import a question bank below.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Certification</th>
                <th className="px-4 py-3">Exams</th>
                <th className="px-4 py-3">Questions</th>
                <th className="px-4 py-3">Buyers</th>
                <th className="px-4 py-3">Price (₹)</th>
                {premium && <th className="px-4 py-3">Sold alone</th>}
                <th className="px-4 py-3">Live</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {packs.map((p) => (
                <MockPackRow key={p.id} pack={p}>
                  <Link href={`/admin/mock-tests/${p.id}`} className="font-medium text-foreground hover:text-accent">
                    {p.certification_title}
                  </Link>
                  <span className="block text-xs text-muted">
                    {p.exam_code} ·{" "}
                    <Link href={`/mock-tests/${p.certification_slug}`} target="_blank" className="hover:text-accent">
                      view on site ↗
                    </Link>
                  </span>
                </MockPackRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <section id="import" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5">
        <div>
          <h2 className="font-semibold">Import a question bank</h2>
          <p className="text-sm text-muted">
            Upload one pack as JSON (format in <code>docs/mock-tests.md</code>). Every question is checked first; nothing is saved if
            any has a problem. A new pack goes live straight away. Importing again replaces the questions of exams with the same title
            and keeps the Live switch. If the certification doesn&apos;t exist yet, the file&apos;s <code>certification</code> object
            creates it (an existing certification is never changed).
          </p>
        </div>
        <ImportPackForm />
      </section>
    </main>
  );
}
