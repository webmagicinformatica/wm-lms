import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PremiumOnboarding } from "@/components/onboarding/premium-onboarding";
import { apiFetch, ApiError } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import type { OnboardingState } from "@/lib/onboarding";
import { getSiteFeatures } from "@/lib/site-features";

export const metadata: Metadata = { title: "Set up Premium", robots: { index: false } };

export default async function OnboardingPage() {
  await requireRole("ADMIN", "STUDENT");
  if (!(await getSiteFeatures()).premium_enabled) notFound();
  let state: OnboardingState;
  try {
    state = await apiFetch<OnboardingState>("/api/premium/onboarding");
  } catch (err) {
    if (err instanceof ApiError && err.status === 402) redirect("/premium");
    throw err;
  }
  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight">Welcome to Premium Career</h1>
        <p className="mt-1 text-sm text-muted">
          Four quick steps (about 3 minutes). Your answers power your job matches, CV tailoring, readiness checks and the AI career coach.
        </p>
      </div>
      <PremiumOnboarding initial={state} />
    </main>
  );
}
