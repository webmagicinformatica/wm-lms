import type { Metadata } from "next";
import Link from "next/link";
import { requireCoursesVisible } from "@/lib/site-features";

import { publicFetch } from "@/lib/public-fetch";
import { LearningPathCatalogItem, LearningPathKind } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import { CatalogTabs } from "@/components/catalog-tabs";
import { CollectionCard } from "@/components/collection-card";

export const metadata: Metadata = pageMetadata({
  title: "Learning Paths & Career Tracks",
  description:
    "Follow curated learning paths and career tracks that sequence courses toward a specific technology skill or job role.",
  path: "/learning-paths",
});

const KIND_TABS: { label: string; param: string; kind: LearningPathKind }[] = [
  { label: "By Technology", param: "technology", kind: "TECHNOLOGY" },
  { label: "By Career Track", param: "career-track", kind: "CAREER_TRACK" },
];

export default async function LearningPathsPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  await requireCoursesVisible(); // P6-22
  const { kind: kindParam } = await searchParams;
  const activeTab = KIND_TABS.find((t) => t.param === kindParam) ?? KIND_TABS[0];
  const isCareerTrack = activeTab.kind === "CAREER_TRACK";

  // Paths with no courses yet aren't listed: an empty "0 courses" card reads
  // as an unfinished site.
  const paths = (
    await publicFetch<LearningPathCatalogItem[]>(`/api/catalog/learning-paths?kind=${activeTab.kind}`).catch(
      () => [] as LearningPathCatalogItem[],
    )
  ).filter((p) => p.course_count > 0);

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-7 sm:py-12">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Learning Paths
          </h1>
          <p className="max-w-2xl text-muted">
            Curated, ordered sequences of courses &mdash; organized by technology to
            build mastery in a subject, or by career track to take you from beginner
            to job-ready for a specific role.
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-10">
        <CatalogTabs active="learning-paths" />

        <div className="flex gap-2">
          {KIND_TABS.map((tab) => (
            <Link
              key={tab.param}
              href={`/learning-paths?kind=${tab.param}`}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                tab.param === activeTab.param
                  ? "bg-accent text-accent-foreground"
                  : "bg-surface text-muted hover:text-foreground border border-border"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {paths.length === 0 ? (
          <p className="text-sm text-muted">
            No {isCareerTrack ? "career tracks" : "learning paths"} available yet.
          </p>
        ) : (
          <ul className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {paths.map((path) => (
              <li key={path.id}>
                <CollectionCard
                  href={`/learning-paths/${path.slug}`}
                  title={path.title}
                  description={path.description}
                  thumbnailUrl={path.thumbnail_url}
                  category={path.category}
                  tools={path.tools}
                  certs={path.certs}
                  courseCount={path.course_count}
                  price={path.price ? { currency: "INR", price: path.price } : undefined}
                  cornerBadge={path.kind === "CAREER_TRACK" ? "Career Track" : "By Technology"}
                  ctaLabel={path.kind === "CAREER_TRACK" ? "View Track" : "View Path"}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
