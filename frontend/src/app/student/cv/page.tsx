import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CvMaker } from "@/components/cv/cv-maker";
import { UpgradeNudge } from "@/components/premium/upgrade-nudge";
import { HubTabs, CAREER_TABS } from "@/components/student/hub-tabs";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { CvResponse } from "@/lib/cv";
import { requireRole } from "@/lib/dal";
import { getPremiumStatus, rupees } from "@/lib/premium-status";
import { getSiteFeatures } from "@/lib/site-features";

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

  if (!cv) {
    const premium = await getPremiumStatus();
    return (
      <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <HubTabs tabs={CAREER_TABS} label="Career" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">CV Builder</h1>
          <p className="mt-1 text-sm text-muted">Build a recruiter-ready CV, pick a template and tailor it to every job.</p>
        </div>
        <UpgradeNudge
          title="The CV Builder is part of Premium Career"
          text="Upload your CV or build one from your verified skills, then download it in six professional templates."
          perks={["Six ATS-friendly templates with your choice of colour", "AI rewrites your summary and bullets", "Tailor your CV to every job in one click"]}
          price={premium ? `${rupees(premium.monthly_price)} / 30 days` : undefined}
          from="cv-builder"
        />
      </main>
    );
  }

  // Desktop: the page fills the dashboard's content pane and the editor and
  // preview columns scroll on their own (see CvMaker). Phones scroll normally.
  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-4 sm:p-6 lg:h-full lg:min-h-0 lg:overflow-hidden lg:px-6 lg:pb-4 lg:pt-5">
      <HubTabs tabs={CAREER_TABS} label="Career" />
      <CvMaker initial={cv} jobSlug={job ?? null} />
    </main>
  );
}
