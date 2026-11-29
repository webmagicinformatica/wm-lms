"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import type { CourseReviewStatus } from "@/lib/course-reviews";

const BASE = "/admin/ratings/courses";

function back(returnTo: string, key: "success" | "error", message: string): never {
  if (!returnTo.startsWith(BASE)) returnTo = BASE;
  // Drop any earlier banner from the URL before adding the new one.
  returnTo = returnTo.replace(/[?&](success|error)=[^&]*/g, "").replace(/^([^?]*)&/, "$1?");
  const sep = returnTo.includes("?") ? "&" : "?";
  redirect(`${returnTo}${sep}${key}=${encodeURIComponent(message)}`);
}

const DONE: Record<CourseReviewStatus, string> = {
  APPROVED: "Review approved. It's now on the course page.",
  HIDDEN: "Review hidden. It no longer shows on the course page.",
  PENDING: "Review moved back to pending.",
};

export async function moderateCourseReviewAction(reviewId: string, status: CourseReviewStatus, returnTo: string) {
  let ok = true;
  try {
    // apiFetch also refreshes the cached public course page (lib/public-cache.ts).
    await apiFetch(`/api/admin/course-reviews/${encodeURIComponent(reviewId)}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch {
    ok = false;
  }
  revalidatePath("/admin/ratings/courses");
  if (ok) back(returnTo, "success", DONE[status]);
  back(returnTo, "error", "Couldn't update the review. Please try again.");
}

export async function deleteCourseReviewAction(reviewId: string, returnTo: string) {
  let ok = true;
  try {
    await apiFetch(`/api/admin/course-reviews/${encodeURIComponent(reviewId)}`, { method: "DELETE" });
  } catch {
    ok = false;
  }
  revalidatePath("/admin/ratings/courses");
  if (ok) back(returnTo, "success", "Review deleted.");
  back(returnTo, "error", "Couldn't delete the review. Please try again.");
}
