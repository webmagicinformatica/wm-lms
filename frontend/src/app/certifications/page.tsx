import type { Metadata } from "next";
import { requireCoursesVisible } from "@/lib/site-features";

import { apiFetch } from "@/lib/api-client";
import { publicFetch } from "@/lib/public-fetch";
import { CERT_VENDORS, OTHER_VENDOR, certVendorOf } from "@/lib/cert-vendors";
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

/** Vendor of a certification track (lib/cert-vendors.ts, shared with the site menu). */
function vendorOf(c: CertificationCatalogItem): string {
  return certVendorOf(c.title, c.certs.map((t) => t.name));
}

export default async function CertificationsPage() {
  await requireCoursesVisible(); // P6-22
  // Tracks with no courses yet are not listed (an empty card reads as an
  // unfinished site), unless they sell mock tests.
  const [all, packs] = await Promise.all([
    publicFetch<CertificationCatalogItem[]>("/api/catalog/certifications").catch(() => [] as CertificationCatalogItem[]),
    apiFetch<MockPack[]>("/api/mock-tests").catch(() => [] as MockPack[]),
  ]);
  const withMocks = new Set(packs.map((p) => p.certification_slug));
  const certifications = all.filter((c) => c.course_count > 0 || withMocks.has(c.slug));
  const groups = [...CERT_VENDORS, OTHER_VENDOR]
    .map((v) => ({ id: v.id, name: v.longName, items: certifications.filter((c) => vendorOf(c) === v.id) }))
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
