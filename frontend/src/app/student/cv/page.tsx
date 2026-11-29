import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CvMaker } from "@/components/cv/cv-maker";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { CvResponse } from "@/lib/cv";
import { requireRole } from "@/lib/dal";
import { getSiteFeatures } from "@/lib/site-features";
import { HubTabs, CAREER_TABS } from "@/components/student/hub-tabs";

export const metadata: Metadata = { title: "CV Builder", robots: { index: false } };

export default async function CvPage({ searchParams }: { searchParams: Promise<{ job?: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  if (!(await getSiteFeatures()).premium_enabled) notFound();
  const { job } = await searchParams;

  let cv: CvResponse | null = null;
  try {
    cv = await apiFetch<CvResponse>("/api/cv");
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 402)) throw err;
  }

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={CAREER_TABS} label="Career" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">CV Builder</h1>
        <p className="mt-1 text-sm text-muted">
          Upload your current CV or start from your verified skills. Edit, pick a theme, download as PDF, and tailor it to each job.
        </p>
      </div>
      {cv ? (
        <CvMaker initial={cv} jobSlug={job ?? null} />
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold">The CV builder is part of Premium</h2>
          <p className="mt-1 text-sm text-muted">
            Upload your CV to update your profile, build a CV from your verified skills, download it in four themes and tailor it to every job with AI.
          </p>
          <Link href="/premium" className="mt-4 inline-flex rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover">
            See Premium
          </Link>
        </div>
      )}
    </main>
  );
}
