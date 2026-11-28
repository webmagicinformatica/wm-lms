import type { Metadata } from "next";

import { apiFetch } from "@/lib/api-client";
import { CertificationCatalogItem } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import { CatalogTabs } from "@/components/catalog-tabs";
import { CollectionCard } from "@/components/collection-card";

export const metadata: Metadata = pageMetadata({
  title: "Certifications",
  description:
    "Prepare for industry certifications with curated course bundles covering the skills and tools you need to get certified.",
  path: "/certifications",
});

export default async function CertificationsPage() {
  // Tracks with no courses yet are not listed (an empty card reads as an unfinished site).
  const certifications = (await apiFetch<CertificationCatalogItem[]>("/api/catalog/certifications")).filter(
    (c) => c.course_count > 0,
  );

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-7 sm:py-12">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Certifications
          </h1>
          <p className="max-w-2xl text-muted">
            Curated course sets that prepare you to earn an industry-recognized certification.
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
        <CatalogTabs active="certifications" />

        {certifications.length === 0 ? (
          <p className="text-sm text-muted">No certifications available yet.</p>
        ) : (
          <ul className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {certifications.map((certification) => (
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
        )}
      </div>
    </main>
  );
}
