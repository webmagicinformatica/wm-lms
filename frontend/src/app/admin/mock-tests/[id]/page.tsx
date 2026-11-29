import Link from "next/link";

import { StatTile } from "@/components/admin/stat-tile";
import { PackSettingsForm } from "@/components/admin/mock-tests/pack-settings-form";
import { apiFetchOrNotFound } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import { formatMoney } from "@/lib/format-money";
import type { MockPackDetail } from "@/lib/mock-admin";

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const pct = (n: number | null) => (n === null ? "–" : `${n}%`);

export default async function AdminMockPackPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const pack = await apiFetchOrNotFound<MockPackDetail>(`/api/admin/mock-tests/${id}`);
  const totalQuestions = pack.exams.reduce((n, e) => n + e.question_count, 0);

  return (
    <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">
      <div>
        <Link href="/admin/mock-tests" className="text-sm text-muted hover:text-foreground">← Mock Tests</Link>
        <h1 className="mt-1 text-xl font-semibold">{pack.certification_title}</h1>
        <p className="text-sm text-muted">
          {pack.exam_code} · {pack.exams.length} exams · {totalQuestions} questions ·{" "}
          <Link href={`/mock-tests/${pack.certification_slug}`} target="_blank" className="text-accent hover:underline">view on site ↗</Link>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Readiness checks" value={String(pack.readiness.checks)} />
        <StatTile label={pack.premium_enabled ? "Past buyers" : "Buyers"} value={String(pack.stats.buyers)} />
        <StatTile label="Learners who tried" value={String(pack.stats.learners)} />
        <StatTile label="Exams finished" value={String(pack.stats.completed)} />
        <StatTile label="Average score" value={pct(pack.stats.avg_percent)} />
        <StatTile label="Pass rate" value={pct(pack.stats.pass_rate)} />
      </div>

      <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5">
        <h2 className="font-semibold">Settings</h2>
        <PackSettingsForm pack={pack} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Exams and questions</h2>
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Exam</th>
                <th className="px-4 py-3">Questions</th>
                <th className="px-4 py-3">Attempts</th>
                <th className="px-4 py-3">Avg score</th>
                <th className="px-4 py-3">Pass rate</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pack.exams.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3 font-medium">{e.title}</td>
                  <td className="px-4 py-3 tabular-nums">{e.question_count}</td>
                  <td className="px-4 py-3 tabular-nums">{e.attempts}</td>
                  <td className="px-4 py-3 tabular-nums">{pct(e.avg_percent)}</td>
                  <td className="px-4 py-3 tabular-nums">{pct(e.pass_rate)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/mock-tests/${pack.id}/exams/${e.id}`} className="font-semibold text-accent hover:text-accent-hover">
                      View &amp; edit questions →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pack.domains.length > 0 && (
          <div className="rounded-lg border border-border bg-surface p-4">
            <h3 className="text-sm font-semibold">Questions per exam domain</h3>
            <ul className="mt-2 grid grid-cols-1 gap-x-10 gap-y-1 text-sm sm:grid-cols-2">
              {pack.domains.map((d) => (
                <li key={d.name} className="flex justify-between gap-3">
                  <span>
                    {d.name}
                    {d.weight ? <span className="text-muted"> (exam weight {d.weight}%)</span> : null}
                  </span>
                  <span className="tabular-nums text-muted">
                    {d.questions} ({totalQuestions ? Math.round((100 * d.questions) / totalQuestions) : 0}%)
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Recent attempts</h2>
        {pack.recent_attempts.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface p-4 text-sm text-muted">No attempts yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Exam</th>
                  <th className="px-4 py-3">Started</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pack.recent_attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      {a.user_name}
                      <span className="block text-xs text-muted">{a.user_email}</span>
                    </td>
                    <td className="px-4 py-3">{a.exam_title}</td>
                    <td className="px-4 py-3 text-xs text-muted">{when(a.started_at)}</td>
                    <td className="px-4 py-3 tabular-nums">{pct(a.percent)}</td>
                    <td className="px-4 py-3">
                      {a.passed === null ? (
                        <span className="text-xs text-muted">In progress</span>
                      ) : a.passed ? (
                        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">Passed</span>
                      ) : (
                        <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-400">Failed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">{pack.premium_enabled ? "Past buyers" : "Buyers"}</h2>
        <p className="-mt-2 text-xs text-muted">
          {pack.premium_enabled
            ? "Mock tests are included in Premium and no longer sold one by one. Learners who bought this pack earlier keep it for good."
            : "Premium members can take every pack without buying, so they appear under attempts only."}
        </p>
        {pack.buyers.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface p-4 text-sm text-muted">No purchases yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">How</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pack.buyers.map((b, i) => (
                  <tr key={i}>
                    <td className="px-4 py-3">
                      {b.user_name}
                      <span className="block text-xs text-muted">{b.user_email}</span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatMoney(b.amount, "INR")}</td>
                    <td className="px-4 py-3 text-xs">{b.via}</td>
                    <td className="px-4 py-3 text-xs text-muted">{when(b.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
