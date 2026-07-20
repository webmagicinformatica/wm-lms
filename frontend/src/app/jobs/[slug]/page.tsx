import type { Metadata } from "next";

import { requirePremiumAccess } from "@/lib/access";
import { apiFetchOrNotFound } from "@/lib/api-client";
import { Job } from "@/lib/types";
import { CategoryBadge } from "@/components/ui/category-badge";
import { TagChips } from "@/components/ui/tag-chips";

// Gated behind requirePremiumAccess(), which hard-redirects anonymous
// visitors (including crawlers) to /jobs/locked before any content renders
// -- noindex rather than full metadata, since indexing a page crawlers can
// never actually see the content of is a doorway-page anti-pattern.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requirePremiumAccess();
  const { slug } = await params;
  const job = await apiFetchOrNotFound<Job>(`/api/jobs/${slug}`);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-8">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted">
            {job.employment_type.replace("_", " ")}
          </span>
          <CategoryBadge category={job.category} />
        </div>
        <h1 className="text-2xl font-semibold">{job.title}</h1>
        <p className="text-sm text-muted">
          {job.company_name}
          {job.location ? ` · ${job.location}` : ""}
        </p>
      </div>

      {job.description && (
        <div
          className="prose dark:prose-invert max-w-none text-foreground"
          dangerouslySetInnerHTML={{ __html: job.description }}
        />
      )}

      <TagChips tags={job.tags} />

      <div className="rounded-md border border-border bg-surface p-4">
        {job.apply_method === "EXTERNAL_LINK" && job.apply_url ? (
          <a
            href={job.apply_url}
            target="_blank"
            rel="noreferrer"
            className="inline-block rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
          >
            Apply now ↗
          </a>
        ) : job.apply_email ? (
          <p className="text-sm">
            To apply, email{" "}
            <a href={`mailto:${job.apply_email}`} className="text-accent hover:underline">
              {job.apply_email}
            </a>
          </p>
        ) : null}
      </div>
    </main>
  );
}
