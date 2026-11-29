"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { OnboardingAnswers, OnboardingState } from "@/lib/onboarding";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function fail(err: unknown, fallback: string): { ok: false; error: string } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return { ok: false, error: detail };
  }
  return { ok: false, error: fallback };
}

export async function saveAnswersAction(answers: OnboardingAnswers): Promise<Result<OnboardingState>> {
  try {
    return { ok: true, data: await apiFetch<OnboardingState>("/api/premium/onboarding", { method: "PUT", body: JSON.stringify({ answers }) }) };
  } catch (err) {
    return fail(err, "Couldn't save. Please try again.");
  }
}

export async function saveProfileAction(profile: {
  headline: string;
  linkedin_url: string;
  portfolio_url: string;
  skill_names: string[];
}): Promise<Result<null>> {
  try {
    await apiFetch("/api/student/profile", {
      method: "PATCH",
      body: JSON.stringify({
        headline: profile.headline.trim() || null,
        linkedin_url: profile.linkedin_url.trim() || null,
        portfolio_url: profile.portfolio_url.trim() || null,
        skill_names: profile.skill_names,
      }),
    });
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't save your profile. Please try again.");
  }
}

export async function finishOnboardingAction(skip: boolean): Promise<Result<null>> {
  try {
    await apiFetch(`/api/premium/onboarding/${skip ? "skip" : "complete"}`, { method: "POST" });
    revalidatePath("/student", "layout");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't save. Please try again.");
  }
}
