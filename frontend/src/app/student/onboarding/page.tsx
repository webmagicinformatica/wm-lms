import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PremiumOnboarding } from "@/components/onboarding/premium-onboarding";
import { apiFetch, ApiError } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import type { OnboardingState } from "@/lib/onboarding";
import { getSiteFeatures } from "@/lib/site-features";

export const metadata: Metadata = { title: "Set up Premium", robots: { index: false } };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ extras?: string; edit?: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  if (!(await getSiteFeatures()).premium_enabled) notFound();
  const { extras, edit } = await searchParams;
  let state: OnboardingState;
  try {
    state = await apiFetch<OnboardingState>("/api/premium/onboarding");
  } catch (err) {
    if (err instanceof ApiError && err.status === 402) redirect("/premium");
    throw err;
  }
  // "Complete your profile" (P4-01): only the new steps, for members who already finished setup.
  const extrasOnly = Boolean(extras) && state.completed;
  // "Edit" next to "Aiming for" on Career home: just the situation and goal steps.
  const editOnly = !extrasOnly && Boolean(edit) && state.completed;
  const mode = extrasOnly ? "extras" : editOnly ? "edit" : "full";
  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight">
          {extrasOnly ? "Complete your profile" : editOnly ? "Your situation and goal" : "Welcome to Premium Career"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {editOnly
            ? "Change your situation, target roles, timeline, work mode or cities. Your job matches and interview suggestions update straight away."
            : extrasOnly
            ? "Four short, optional steps (about 2 minutes): pay, skills, education and job alerts. Better answers mean better job matches and interview practice."
            : "Short steps, one topic each (about 4 minutes; skip the optional ones). Your answers power your job matches, CV tailoring, readiness checks and the AI career coach. If you leave, you'll pick up where you stopped."}
        </p>
      </div>
      <PremiumOnboarding initial={state} mode={mode} />
    </main>
  );
}
