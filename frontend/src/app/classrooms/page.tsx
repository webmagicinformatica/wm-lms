import type { Metadata } from "next";

import { apiFetch } from "@/lib/api-client";
import { ClassroomCatalogItem } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import { CatalogTabs } from "@/components/catalog-tabs";
import { CollectionCard } from "@/components/collection-card";
import { requireLiveTraining } from "@/lib/site-features";

export const metadata: Metadata = pageMetadata({
  title: "Classrooms",
  description:
    "Explore structured, live-online classrooms combining multiple courses, mentorship, and career support to help you land your next role.",
  path: "/classrooms",
});

export default async function ClassroomsPage() {
  await requireLiveTraining();
  const classrooms = await apiFetch<ClassroomCatalogItem[]>("/api/catalog/classrooms");

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-7 sm:py-12">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Classrooms
          </h1>
          <p className="max-w-2xl text-muted">
            Bundled training classrooms made up of multiple courses, run as scheduled batches
            online or in person.
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
        <CatalogTabs active="classrooms" />

        {classrooms.length === 0 ? (
          <p className="text-sm text-muted">No classrooms available yet.</p>
        ) : (
          <ul className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {classrooms.map((classroom) => (
              <li key={classroom.id}>
                <CollectionCard
                  href={`/classrooms/${classroom.slug}`}
                  title={classroom.title}
                  description={classroom.description}
                  thumbnailUrl={classroom.thumbnail_url}
                  category={classroom.category}
                  tools={classroom.tools}
                  certs={classroom.certs}
                  courseCount={classroom.course_count}
                  price={{ currency: classroom.currency, price: classroom.price }}
                  ctaLabel="View Classroom"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
