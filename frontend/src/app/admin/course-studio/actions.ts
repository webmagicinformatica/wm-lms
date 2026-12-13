"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import type { JobLevel, Outline, StudioJobDetail, StudioSettings, StudioSettingsInput } from "@/lib/course-studio";

const BASE = "/api/admin/course-studio";

function refresh() {
  revalidatePath("/admin/course-studio", "layout");
}

async function post<T = unknown>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(`${BASE}${path}`, {
    method: "POST",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

export async function createJobAction(input: {
  topic: string;
  audience?: string;
  level?: JobLevel;
  target_lessons?: number;
  target_minutes?: number;
  notes?: string;
  course_id?: string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const job = await post<StudioJobDetail>("/jobs", input);
    refresh();
    return { ok: true, data: { id: job.id } };
  } catch (err) {
    return handleActionError(err, "Couldn't start the course. Please try again.");
  }
}

export async function saveOutlineAction(jobId: string, outline: Outline): Promise<ActionResult> {
  try {
    await apiFetch(`${BASE}/jobs/${jobId}/outline`, { method: "PUT", body: JSON.stringify({ outline }) });
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't save the outline.");
  }
}

export async function regenerateOutlineAction(jobId: string, feedback: string): Promise<ActionResult> {
  try {
    await post(`/jobs/${jobId}/regenerate-outline`, feedback.trim() ? { feedback: feedback.trim() } : {});
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't ask for a new outline.");
  }
}

/** Returns the job's course (created on approval for a new course) so the caller can open its editor. */
export async function approveJobAction(jobId: string): Promise<ActionResult<{ course_id: string | null }>> {
  try {
    const job = await post<StudioJobDetail>(`/jobs/${jobId}/approve`);
    refresh();
    revalidatePath("/admin/courses");
    if (job?.course_id) revalidatePath(`/instructor/courses/${job.course_id}/edit`);
    return { ok: true, data: { course_id: job?.course_id ?? null } };
  } catch (err) {
    return handleActionError(err, "Couldn't start the build.");
  }
}

export async function jobControlAction(jobId: string, action: "pause" | "resume" | "cancel"): Promise<ActionResult> {
  try {
    await post(`/jobs/${jobId}/${action}`);
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteJobAction(jobId: string): Promise<ActionResult> {
  try {
    await apiFetch(`${BASE}/jobs/${jobId}`, { method: "DELETE" });
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't delete the job.");
  }
}

export async function retryItemAction(jobId: string, itemId: string): Promise<ActionResult> {
  try {
    await post(`/jobs/${jobId}/items/${itemId}/retry`);
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't retry this item.");
  }
}

export async function regenerateItemAction(jobId: string, itemId: string, feedback: string): Promise<ActionResult> {
  try {
    await post(`/jobs/${jobId}/items/${itemId}/regenerate`, feedback.trim() ? { feedback: feedback.trim() } : {});
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't regenerate this item.");
  }
}

export async function renderJobAction(jobId: string, itemIds?: string[]): Promise<ActionResult> {
  try {
    await post(`/jobs/${jobId}/render`, itemIds ? { item_ids: itemIds } : {});
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't start the video render.");
  }
}

export async function renderItemAction(jobId: string, itemId: string): Promise<ActionResult> {
  try {
    await post(`/jobs/${jobId}/items/${itemId}/render`);
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't start the video render.");
  }
}

export async function saveStudioSettingsAction(input: StudioSettingsInput): Promise<ActionResult<StudioSettings>> {
  try {
    const s = await apiFetch<StudioSettings>(`${BASE}/settings`, { method: "PUT", body: JSON.stringify(input) });
    refresh();
    return { ok: true, data: s };
  } catch (err) {
    return handleActionError(err, "Couldn't save the settings.");
  }
}

export async function generateRenderSecretAction(): Promise<ActionResult<string>> {
  try {
    const r = await post<{ secret: string }>("/settings/render-secret");
    refresh();
    return { ok: true, data: r.secret };
  } catch (err) {
    return handleActionError(err, "Couldn't generate the render secret.");
  }
}
