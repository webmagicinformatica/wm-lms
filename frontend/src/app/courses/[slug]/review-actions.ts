"use server";

import { revalidatePath } from "next/cache";

import { ApiError, apiFetch } from "@/lib/api-client";
import { REVIEW_MAX_CHARS, type MyCourseReview } from "@/lib/course-reviews";

export type CourseReviewFormState =
  | { status: "idle" }
  | { status: "saved"; review: MyCourseReview }
  | { status: "error"; message: string };

/** Learner rates a course they finished (P5-09); it waits for admin approval. */
export async function saveCourseReviewAction(
  courseId: string,
  slug: string,
  _prev: CourseReviewFormState,
  formData: FormData,
): Promise<CourseReviewFormState> {
  const rating = Number(formData.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { status: "error", message: "Choose a star rating from 1 to 5." };
  }
  const review = String(formData.get("review") ?? "").trim();
  if (review.length > REVIEW_MAX_CHARS) {
    return { status: "error", message: `Please keep your review under ${REVIEW_MAX_CHARS} characters.` };
  }
  try {
    const saved = await apiFetch<MyCourseReview>(`/api/student/courses/${encodeURIComponent(courseId)}/review`, {
      method: "PUT",
      body: JSON.stringify({ rating, review: review || null }),
    });
    revalidatePath(`/courses/${slug}`);
    return { status: "saved", review: saved };
  } catch (err) {
    const detail =
      err instanceof ApiError && err.body && typeof (err.body as { detail?: unknown }).detail === "string"
        ? (err.body as { detail: string }).detail
        : "Couldn't save your review. Please try again.";
    return { status: "error", message: detail };
  }
}
