import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";
import { pageMetadata } from "@/lib/seo";
import type { MockPack } from "@/lib/mock-tests";

export const metadata: Metadata = pageMetadata({
  title: "Certification Mock Tests",
  description: "Full-length, timed practice exams for AWS, Azure, Google Cloud, Kubernetes and HashiCorp certifications, with explanations and results by domain.",
  path: "/mock-tests",
});

export default async function MockTestsPage() {
  const packs = await apiFetch<MockPack[]>("/api/mock-tests");
  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Certification mock tests</h1>
          <p className="max-w-2xl text-muted">
            Full-length, timed practice exams with explanations for every answer. Know you&apos;re ready before you book.
          </p>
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
                  <span className="mt-auto pt-2 text-base font-bold text-foreground">{formatMoney(p.price, p.currency)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
