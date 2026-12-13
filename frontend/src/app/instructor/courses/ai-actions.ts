"use server";

import { revalidatePath } from "next/cache";

import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import { apiFetch } from "@/lib/api-client";
import { safeApiPath } from "@/lib/safe-api-path";
import type { LessonAI, LessonAIAction, StudioJobDetail } from "@/lib/course-studio";
import { requireRole } from "@/lib/dal";

/**
 * Server Actions for the AI tools inside the course editor (Phase 8b,
 * docs/course-studio.md "Course editor integration"). Admin only: the
 * backend enforces it too, this just fails fast with a readable message.
 */

const BASE = "/api/admin/course-studio";

function refresh(courseId: string) {
  revalidatePath(`/instructor/courses/${courseId}/edit`);
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(`${BASE}${safeApiPath(path)}`, {
    method: "POST",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

/** Write with AI / Improve / Make video on one lesson. */
export async function lessonAIAction(
  courseId: string,
  lessonId: string,
  action: LessonAIAction,
  feedback?: string,
): Promise<ActionResult<LessonAI>> {
  await requireRole("ADMIN");
  try {
    const note = feedback?.trim();
    const ai = await post<LessonAI>(`/courses/${courseId}/lessons/${lessonId}/ai`, { action, ...(note ? { feedback: note } : {}) });
    refresh(courseId);
    return { ok: true, data: ai };
  } catch (err) {
    return handleActionError(err, "Couldn't start the AI on this lesson.");
  }
}

/** Keep (write the proposal into the lesson) or discard an Improve proposal. */
export async function lessonProposalAction(
  courseId: string,
  lessonId: string,
  decision: "keep" | "discard",
): Promise<ActionResult<LessonAI>> {
  await requireRole("ADMIN");
  try {
    const ai = await post<LessonAI>(`/courses/${courseId}/lessons/${lessonId}/ai/proposal/${decision}`);
    refresh(courseId);
    return { ok: true, data: ai };
  } catch (err) {
    return handleActionError(err, decision === "keep" ? "Couldn't save the new text." : "Couldn't discard the proposal.");
  }
}

/** Queues up to `limit` empty lessons (backend default 50); `remaining` are left for another run. */
export async function fillEmptyLessonsAction(courseId: string): Promise<ActionResult<{ queued: number; remaining: number }>> {
  await requireRole("ADMIN");
  try {
    const r = await post<{ queued: number; lesson_ids: string[]; remaining?: number }>(`/courses/${courseId}/ai/fill-empty`, {});
    refresh(courseId);
    return { ok: true, data: { queued: r.queued, remaining: r.remaining ?? 0 } };
  } catch (err) {
    return handleActionError(err, "Couldn't queue the empty lessons.");
  }
}

export async function startSectionJobAction(
  courseId: string,
  input: { brief: string; lessons: number; include_lab: boolean; minutes?: number },
): Promise<ActionResult<{ id: string }>> {
  await requireRole("ADMIN");
  try {
    const job = await post<StudioJobDetail>(`/courses/${courseId}/ai/sections`, input);
    refresh(courseId);
    return { ok: true, data: { id: job.id } };
  } catch (err) {
    return handleActionError(err, "Couldn't start the section outline.");
  }
}

/** Pause, resume or cancel studio jobs of this course (the progress banner, a section job). */
export async function courseJobsControlAction(
  courseId: string,
  jobIds: string[],
  action: "pause" | "resume" | "cancel",
): Promise<ActionResult> {
  await requireRole("ADMIN");
  // Jobs can be in different states (one paused by a limit, one outlining), so
  // a refusal for one doesn't stop the rest; only a refusal for all is shown.
  let firstError: unknown = null;
  let succeeded = 0;
  for (const id of jobIds) {
    try {
      await post(`/jobs/${id}/${action}`);
      succeeded += 1;
    } catch (err) {
      firstError ??= err;
    }
  }
  refresh(courseId);
  if (succeeded === 0 && firstError) return handleActionError(firstError);
  return { ok: true, data: undefined };
}
