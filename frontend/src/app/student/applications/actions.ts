"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { AppStatus, AtsResult, Interview } from "@/lib/career-tools";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function fail(err: unknown, fallback: string): { ok: false; error: string } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return { ok: false, error: detail };
    if (err.status === 429) return { ok: false, error: "You've used a lot of AI checks this hour. Please try again later." };
  }
  return { ok: false, error: fallback };
}

// ----- ATS check + cover letter (job readiness page) -----

export async function atsCheckAction(slug: string): Promise<Result<{ ats: AtsResult; ats_at: string }>> {
  try {
    return { ok: true, data: await apiFetch(`/api/jobs/${slug}/ats-check`, { method: "POST" }) };
  } catch (err) {
    return fail(err, "Couldn't check your CV just now.");
  }
}

export async function coverLetterAction(slug: string, tone: string): Promise<Result<{ cover_letter: string; cover_tone: string }>> {
  try {
    return {
      ok: true,
      data: await apiFetch(`/api/jobs/${slug}/cover-letter`, { method: "POST", body: JSON.stringify({ tone }) }),
    };
  } catch (err) {
    return fail(err, "Couldn't write the cover letter just now.");
  }
}

export async function saveCoverLetterAction(slug: string, text: string): Promise<Result<null>> {
  try {
    await apiFetch(`/api/jobs/${slug}/cover-letter`, { method: "PUT", body: JSON.stringify({ cover_letter: text }) });
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't save your edits.");
  }
}

// ----- Application tracker -----

export async function setApplicationAction(jobId: string, status: AppStatus, notes?: string): Promise<Result<null>> {
  try {
    await apiFetch(`/api/applications/${jobId}`, {
      method: "PUT",
      body: JSON.stringify(notes === undefined ? { status } : { status, notes }),
    });
    revalidatePath("/student/applications");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't update the application.");
  }
}

export async function removeApplicationAction(jobId: string): Promise<Result<null>> {
  try {
    await apiFetch(`/api/applications/${jobId}`, { method: "DELETE" });
    revalidatePath("/student/applications");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't remove it.");
  }
}

export async function setAlertsAction(enabled: boolean): Promise<Result<null>> {
  try {
    await apiFetch("/api/applications/alerts", { method: "PUT", body: JSON.stringify({ enabled }) });
    revalidatePath("/student/applications");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't change job alerts.");
  }
}

// ----- Mock interviews -----

export async function startInterviewAction(input: { job_slug?: string; role?: string }): Promise<Result<Interview>> {
  try {
    const iv = await apiFetch<Interview>("/api/interviews", { method: "POST", body: JSON.stringify(input) });
    revalidatePath("/student/interviews");
    return { ok: true, data: iv };
  } catch (err) {
    return fail(err, "Couldn't start the interview just now.");
  }
}

export async function answerInterviewAction(id: string, answer: string): Promise<Result<Interview>> {
  try {
    const iv = await apiFetch<Interview>(`/api/interviews/${id}/answer`, { method: "POST", body: JSON.stringify({ answer }) });
    revalidatePath("/student/interviews");
    return { ok: true, data: iv };
  } catch (err) {
    return fail(err, "Couldn't score that answer just now. Your answer is still in the box: try again.");
  }
}

export async function finishInterviewAction(id: string): Promise<Result<Interview | null>> {
  try {
    const iv = await apiFetch<Interview>(`/api/interviews/${id}/finish`, { method: "POST" });
    revalidatePath("/student/interviews");
    return { ok: true, data: iv };
  } catch (err) {
    if (err instanceof ApiError && err.status === 410) return { ok: true, data: null };
    return fail(err, "Couldn't finish the interview.");
  }
}
