"use server";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Certificate, InstructorSlot, LessonNote, LessonRating, MilestoneStudent } from "@/lib/types";

export async function saveLessonNoteAction(lessonId: string, courseId: string, body: string): Promise<LessonNote> {
  return apiFetch<LessonNote>(`/api/lessons/${lessonId}/note?course_id=${courseId}`, {
    method: "PUT",
    body: JSON.stringify({ body }),
  });
}

export async function submitLessonRatingAction(
  lessonId: string,
  courseId: string,
  rating: number,
  feedback: string,
): Promise<{ ok: true; rating: LessonRating } | { ok: false; error: string }> {
  try {
    const saved = await apiFetch<LessonRating>(`/api/lessons/${lessonId}/rating?course_id=${courseId}`, {
      method: "PUT",
      body: JSON.stringify({ rating, feedback }),
    });
    return { ok: true, rating: saved };
  } catch (err) {
    // The server explains what's wrong with the review (too short, not real words...).
    const detail = err instanceof ApiError ? (err.body as { detail?: unknown } | null)?.detail : null;
    return { ok: false, error: typeof detail === "string" ? detail : "Couldn't save. Please try again." };
  }
}

export async function setLessonProgressAction(
  lessonId: string,
  courseId: string,
  completed: boolean,
): Promise<{
  completed: boolean;
  certificates_issued: Certificate[];
  milestones_awarded: MilestoneStudent[];
}> {
  return apiFetch<{
    completed: boolean;
    certificates_issued: Certificate[];
    milestones_awarded: MilestoneStudent[];
  }>(`/api/lessons/${lessonId}/progress?course_id=${courseId}`, {
    method: "PUT",
    body: JSON.stringify({ completed }),
  });
}

export async function setLessonBookmarkAction(
  lessonId: string,
  courseId: string,
  bookmarked: boolean,
): Promise<{ bookmarked: boolean }> {
  return apiFetch<{ bookmarked: boolean }>(`/api/lessons/${lessonId}/bookmark?course_id=${courseId}`, {
    method: "PUT",
    body: JSON.stringify({ bookmarked }),
  });
}

export async function bookInstructorSlotAction(
  instructorId: string,
  slotId: string,
  topic: string | null,
): Promise<InstructorSlot> {
  try {
    return await apiFetch<InstructorSlot>(`/api/instructors/${instructorId}/slots/${slotId}/book`, {
      method: "POST",
      body: JSON.stringify({ topic }),
    });
  } catch (err) {
    // Re-throw as a plain Error carrying the backend's actual reason (e.g.
    // "one session per week" vs "slot just taken") -- ApiError's own message
    // is just "API request failed with status 409", and only Error.message
    // survives the Server Action -> Client Component boundary.
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") throw new Error(body.detail);
    }
    throw err;
  }
}

export async function cancelInstructorBookingAction(
  instructorId: string,
  slotId: string,
): Promise<InstructorSlot> {
  return apiFetch<InstructorSlot>(`/api/instructors/${instructorId}/slots/${slotId}/cancel-booking`, {
    method: "POST",
  });
}
