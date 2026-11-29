"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { FeaturedCourseItem } from "@/lib/types";

const PATH = "/admin/homepage";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

/** Trust claims + brand instructor profile (P5-01..P5-03). */
export async function updateHomepageSettingsAction(formData: FormData) {
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  const payload = {
    learner_count: text("learner_count"),
    show_rating: formData.get("show_rating") === "on",
    rating_value: text("rating_value"),
    rating_count: text("rating_count"),
    rating_source: text("rating_source"),
    show_alumni: formData.get("show_alumni") === "on",
    alumni_heading: text("alumni_heading"),
    alumni_logos: formData.getAll("alumni_logos").map(String),
    show_testimonials: formData.get("show_testimonials") === "on",
    testimonials_heading: text("testimonials_heading"),
    instructor_bio: text("instructor_bio"),
    instructor_logo_url: text("instructor_logo_url"),
    instructor_youtube_url: text("instructor_youtube_url"),
  };
  try {
    await apiFetch<unknown>("/api/admin/homepage-settings", { method: "PUT", body: JSON.stringify(payload) });
  } catch (err) {
    if (err instanceof ApiError && err.status === 422) {
      // Pydantic's message for the first bad field, in plain words.
      const detail = (err.body as { detail?: { msg?: string; loc?: string[] }[] } | null)?.detail;
      const first = Array.isArray(detail) ? detail[0] : null;
      const field = first?.loc?.[first.loc.length - 1]?.replace(/_/g, " ");
      const msg = first?.msg?.replace(/^Value error, /, "") ?? "Check the values and try again.";
      redirect(`${PATH}?error=${encodeURIComponent(field ? `${field}: ${msg}` : msg)}`);
    }
    handleActionError(err);
  }
  // Every public page reads these values.
  revalidatePath("/", "layout");
  redirect(`${PATH}?success=${encodeURIComponent("Homepage settings saved. Every page now shows the new values.")}`);
}

export async function addFeaturedCourseAction(_entityId: string, formData: FormData) {
  const courseId = String(formData.get("course_id") ?? "");
  if (!courseId) return;

  try {
    await apiFetch<FeaturedCourseItem>("/api/admin/featured-courses", {
      method: "POST",
      body: JSON.stringify({ course_id: courseId }),
    });
  } catch (err) {
    handleActionError(err);
  }
  redirect(PATH);
}

export async function removeFeaturedCourseAction(_entityId: string, itemId: string) {
  try {
    await apiFetch<void>(`/api/admin/featured-courses/${itemId}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(err);
  }
  redirect(PATH);
}

export async function moveFeaturedCourseAction(
  _entityId: string,
  items: FeaturedCourseItem[],
  itemId: string,
  direction: "up" | "down",
) {
  const index = items.findIndex((i) => i.id === itemId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= items.length) return;

  const reordered = [...items];
  [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];

  try {
    await apiFetch<void>("/api/admin/featured-courses/reorder", {
      method: "PATCH",
      body: JSON.stringify(reordered.map((item, i) => ({ id: item.id, order: i }))),
    });
  } catch (err) {
    handleActionError(err);
  }
  redirect(PATH);
}
