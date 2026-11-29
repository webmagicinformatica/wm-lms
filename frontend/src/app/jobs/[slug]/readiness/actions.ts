"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { AssessmentQuestion, AssessmentResult } from "@/lib/career";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function fail(err: unknown, fallback: string): { ok: false; error: string } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return { ok: false, error: detail };
  }
  return { ok: false, error: fallback };
}

export async function loadAssessmentAction(slug: string): Promise<Result<AssessmentQuestion[]>> {
  try {
    const r = await apiFetch<{ questions: AssessmentQuestion[] }>(`/api/jobs/${slug}/assessment`);
    return { ok: true, data: r.questions };
  } catch (err) {
    return fail(err, "Couldn't load the assessment.");
  }
}

export async function submitAssessmentAction(slug: string, answers: (number | null)[]): Promise<Result<AssessmentResult>> {
  try {
    const r = await apiFetch<AssessmentResult>(`/api/jobs/${slug}/assessment`, {
      method: "POST",
      body: JSON.stringify({ answers }),
    });
    revalidatePath(`/jobs/${slug}/readiness`);
    return { ok: true, data: r };
  } catch (err) {
    return fail(err, "Couldn't submit. Please try again.");
  }
}

export async function askCoachAction(slug: string, question: string): Promise<Result<{ answer: string; remaining_today: number }>> {
  try {
    return { ok: true, data: await apiFetch(`/api/jobs/${slug}/coach`, { method: "POST", body: JSON.stringify({ question }) }) };
  } catch (err) {
    return fail(err, "The coach couldn't answer just now.");
  }
}
