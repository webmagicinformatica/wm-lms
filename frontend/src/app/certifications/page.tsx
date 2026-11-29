import type { Metadata } from "next";

import { apiFetch } from "@/lib/api-client";
import { CertificationCatalogItem } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import type { MockPack } from "@/lib/mock-tests";
import { CatalogTabs } from "@/components/catalog-tabs";
import { CollectionCard } from "@/components/collection-card";

export const metadata: Metadata = pageMetadata({
  title: "Certifications",
  description:
    "Prepare for industry certifications with curated course bundles covering the skills and tools you need to get certified.",
  path: "/certifications",
});

const VENDORS = [
  { id: "aws", name: "AWS", match: /\b(aws|amazon)\b/i },
  { id: "azure", name: "Microsoft Azure", match: /\b(azure|microsoft)\b/i },
  { id: "google-cloud", name: "Google Cloud", match: /\b(google|gcp)\b/i },
  { id: "kubernetes", name: "Kubernetes (CNCF)", match: /\b(kubernetes|cka|ckad|cks|kcna|cncf)\b/i },
  { id: "hashicorp", name: "HashiCorp", match: /\b(hashicorp|terraform|vault|consul)\b/i },
] as const;

/** Vendor of a certification track, from its title (titles start with the
 * vendor name). Anything unmatched goes under "Other". */
function vendorOf(c: CertificationCatalogItem): string {
  const text = `${c.title} ${c.certs.map((t) => t.name).join(" ")}`;
  return VENDORS.find((v) => v.match.test(c.title))?.id ?? VENDORS.find((v) => v.match.test(text))?.id ?? "other";
}

export default async function CertificationsPage() {
  // Tracks with no courses yet are not listed (an empty card reads as an
  // unfinished site), unless they sell mock tests.
  const [all, packs] = await Promise.all([
    apiFetch<CertificationCatalogItem[]>("/api/catalog/certifications"),
    apiFetch<MockPack[]>("/api/mock-tests").catch(() => [] as MockPack[]),
  ]);
  const withMocks = new Set(packs.map((p) => p.certification_slug));
  const certifications = all.filter((c) => c.course_count > 0 || withMocks.has(c.slug));
  const groups = [...VENDORS, { id: "other", name: "Other certifications" }]
    .map((v) => ({ id: v.id, name: v.name, items: certifications.filter((c) => vendorOf(c) === v.id) }))
    .filter((g) => g.items.length > 0);

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-7 sm:py-12">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Certifications
          </h1>
          <p className="max-w-2xl text-muted">
            Exam-by-exam prep tracks for AWS, Microsoft Azure, Google Cloud, Kubernetes and HashiCorp certifications.
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
        <CatalogTabs active="certifications" />

        {certifications.length === 0 ? (
          <p className="text-sm text-muted">No certifications available yet.</p>
        ) : (
          <>
            <nav aria-label="Certification vendors" className="flex flex-wrap gap-2">
              {groups.map((g) => (
                <a
                  key={g.id}
                  href={`#${g.id}`}
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium text-foreground hover:border-accent/60"
                >
                  {g.name}
                  <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted">{g.items.length}</span>
                </a>
              ))}
            </nav>
            {groups.map((g) => (
              <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="flex scroll-mt-24 flex-col gap-4">
                <h2 id={`${g.id}-h`} className="text-xl font-bold text-foreground sm:text-2xl">
                  {g.name}{" "}
                  <span className="text-base font-medium text-muted">
                    · {g.items.length} track{g.items.length === 1 ? "" : "s"}
                  </span>
                </h2>
                <ul className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((certification) => (
                    <li key={certification.id}>
                      <CollectionCard
                        href={`/certifications/${certification.slug}`}
                        title={certification.title}
                        description={certification.description}
                        thumbnailUrl={certification.thumbnail_url}
                        category={certification.category}
                        tools={certification.tools}
                        certs={certification.certs}
                        courseCount={certification.course_count}
                        ctaLabel="View Certification"
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </main>
  );
}
