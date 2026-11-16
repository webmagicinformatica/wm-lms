import type { Metadata } from "next";
import Link from "next/link";

import { apiFetchOrNotFound } from "@/lib/api-client";
import { CertificationCatalogDetail } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import { CourseBanner } from "@/components/course-banner";
import { CategoryBadge } from "@/components/ui/category-badge";
import { TagChips } from "@/components/ui/tag-chips";
import { ToolBadges } from "@/components/ui/tool-badges";
import { TalkToAdvisorCard } from "@/components/talk-to-advisor-card";
import { formatMoney } from "@/lib/format-money";
import { effectivePrice, getSiteFeatures } from "@/lib/site-features";
import { ComingSoonBadge } from "@/components/coming-soon-badge";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const certification = await apiFetchOrNotFound<CertificationCatalogDetail>(
    `/api/catalog/certifications/${slug}`,
  );
  return pageMetadata({
    title: certification.title,
    description: certification.description,
    path: `/certifications/${slug}`,
    image: certification.thumbnail_url,
  });
}

export default async function CertificationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const features = await getSiteFeatures();
  const { slug } = await params;
  const certification = await apiFetchOrNotFound<CertificationCatalogDetail>(
    `/api/catalog/certifications/${slug}`,
  );

  return (
    <main className="flex-1 bg-background">
      <div className="bg-gradient-to-br from-emerald-500 to-green-600">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-6 py-7 sm:py-12 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              Certification
            </span>
            <CategoryBadge category={certification.category} variant="on-color" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{certification.title}</h1>
          {certification.description && (
            <div
              className="prose prose-invert max-w-2xl text-white/85"
              dangerouslySetInnerHTML={{ __html: certification.description }}
            />
          )}
          <p className="text-sm text-white/70">
            {certification.courses.filter((c) => !c.coming_soon).length} courses to help you get certified
            {certification.courses.some((c) => c.coming_soon) &&
              `, ${certification.courses.filter((c) => c.coming_soon).length} more coming soon`}
          </p>
          <TagChips tags={certification.tags} variant="on-color" />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-6 py-10 lg:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          {(certification.tools.length > 0 || certification.certs.length > 0) && (
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:flex-row sm:gap-8">
              {certification.tools.length > 0 && (
                <div className="flex flex-1 flex-col gap-2">
                  <span className="text-sm font-semibold text-foreground">Tools you&apos;ll learn</span>
                  <ToolBadges tools={certification.tools} />
                </div>
              )}
              {certification.certs.length > 0 && (
                <div className="flex flex-1 flex-col gap-2">
                  <span className="text-sm font-semibold text-foreground">Certification</span>
                  <ToolBadges tools={certification.certs} />
                </div>
              )}
            </div>
          )}

          <h2 className="text-lg font-semibold text-foreground">Courses in this certification</h2>
          {certification.courses.length === 0 ? (
            <p className="text-sm text-muted">No published courses in this certification yet.</p>
          ) : (
            <ol className="flex flex-col gap-4">
              {certification.courses.map((course, index) => (
                <li key={course.id}>
                  <Link
                    href={`/courses/${course.slug}`}
                    className="group flex items-center gap-4 rounded-xl border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-lg"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-background text-sm font-semibold text-muted">
                      {index + 1}
                    </span>
                    <CourseBanner
                      thumbnailUrl={course.thumbnail_url}
                      alt={course.title}
                      className="h-14 w-20 shrink-0 rounded-md"
                    />
                    <div className="flex flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-2 font-semibold text-foreground group-hover:text-accent">
                        {course.title}
                        {course.coming_soon && <ComingSoonBadge />}
                      </span>
                      {course.instructor_display_name && (
                        <span className="text-xs text-muted">by {course.instructor_display_name}</span>
                      )}
                      {course.description && (
                        <div
                          className="prose prose-sm line-clamp-1 max-w-none text-sm text-muted"
                          dangerouslySetInnerHTML={{ __html: course.description }}
                        />
                      )}
                    </div>
                    {!course.coming_soon && (
                      <span className="shrink-0 text-sm font-semibold text-foreground">
                        {effectivePrice(course.price, features) === 0 ? "Free" : formatMoney(course.price, course.currency)}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>

        <aside className="h-fit lg:sticky lg:top-20">
          <TalkToAdvisorCard />
        </aside>
      </div>
    </main>
  );
}
