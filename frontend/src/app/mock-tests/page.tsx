import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";
import { pageMetadata } from "@/lib/seo";
import { getSiteFeatures, requireStoreOpenOrMember } from "@/lib/site-features";
import type { MockPack } from "@/lib/mock-tests";
import { ClockIcon, SparkleIcon } from "@/components/ui/icons";

export const metadata: Metadata = pageMetadata({
  title: "Certification Mock Tests",
  description:
    "Free readiness checks and full-length, timed practice exams for in-demand cloud certifications, with explanations and results by domain.",
  path: "/mock-tests",
});

export default async function MockTestsPage() {
  await requireStoreOpenOrMember(); // P6-26
  const [packs, features] = await Promise.all([apiFetch<MockPack[]>("/api/mock-tests"), getSiteFeatures()]);
  const premium = features.premium_enabled;
  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Certification mock tests</h1>
          <p className="max-w-2xl text-muted">
            Full-length, timed practice exams with explanations for every answer. Start with a free 15-question readiness
            check and know you&apos;re ready before you book.
          </p>
          {premium && (
            <p className="mt-1 flex w-fit items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-sm text-foreground">
              <SparkleIcon className="h-4 w-4 shrink-0 text-accent" />
              Every mock test is included in{" "}
              <Link href="/premium?from=mock-catalog" className="font-semibold text-accent hover:text-accent-hover">
                Premium
              </Link>
            </p>
          )}
        </div>
        {packs.length === 0 ? (
          <p className="rounded-2xl border border-border bg-surface p-6 text-muted">The first mock tests are on their way.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {packs.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/mock-tests/${p.certification_slug}`}
                  className="flex h-full flex-col gap-2 rounded-2xl border border-border bg-surface p-5 hover:border-accent/60"
                >
                  <span className="w-fit rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent">{p.exam_code}</span>
                  <span className="text-lg font-semibold text-foreground">{p.certification_title}</span>
                  <span className="text-sm text-muted">
                    {p.exams.length} exams · {p.exams.reduce((n, e) => n + e.question_count, 0)} questions · {p.duration_minutes} min each
                  </span>
                  <span className="mt-auto flex flex-wrap items-center gap-2 pt-3 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-1 text-emerald-700 dark:text-emerald-300">
                      <ClockIcon className="h-3.5 w-3.5" /> Free readiness check
                    </span>
                    {premium ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent/12 px-2 py-1 text-accent">
                        <SparkleIcon className="h-3.5 w-3.5" /> Included in Premium
                      </span>
                    ) : null}
                    {premium && p.sales_open && (
                      <span className="font-medium text-muted">or {formatMoney(p.price, p.currency)} on its own</span>
                    )}
                    {premium ? null : (
                      <span className="text-base font-bold text-foreground">{formatMoney(p.price, p.currency)}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
