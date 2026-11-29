import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { Applications } from "@/lib/career-tools";
import { requireRole } from "@/lib/dal";
import { getSiteFeatures } from "@/lib/site-features";
import { ApplicationTracker } from "@/components/career/application-tracker";
import { PremiumLocked } from "@/components/career/premium-locked";
import { HubTabs, CAREER_TABS } from "@/components/student/hub-tabs";

export const metadata: Metadata = { title: "My applications", robots: { index: false } };

export default async function ApplicationsPage() {
  await requireRole("ADMIN", "STUDENT");
  if (!(await getSiteFeatures()).premium_enabled) notFound();

  let data: Applications | null = null;
  try {
    data = await apiFetch<Applications>("/api/applications");
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 402)) throw err;
  }

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={CAREER_TABS} label="Career" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My applications</h1>
        <p className="mt-1 text-sm text-muted">
          Every job you save or apply for, from Saved to Offer. Move a job along as it progresses and keep notes (who referred
          you, interview dates, salary discussed).
        </p>
      </div>
      {data ? (
        <ApplicationTracker initial={data} />
      ) : (
        <PremiumLocked
          title="The application tracker is part of Premium"
          text="Track every application from Saved to Offer, keep notes, and get new jobs that match your skills by email every week."
        />
      )}
    </main>
  );
}
