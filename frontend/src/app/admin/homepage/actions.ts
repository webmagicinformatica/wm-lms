"use server";

import { redirect } from "next/navigation";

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
