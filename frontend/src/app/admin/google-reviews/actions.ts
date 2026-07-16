"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";

const PATH = "/admin/google-reviews";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

export async function syncGoogleReviewsAction() {
  let synced = 0;
  try {
    const result = await apiFetch<{ synced: number }>("/api/admin/reviews/sync", { method: "POST" });
    synced = result.synced;
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent(`Synced ${synced} review${synced === 1 ? "" : "s"}.`)}`);
}

export async function addManualReviewAction(formData: FormData) {
  const author_name = String(formData.get("author_name") ?? "").trim();
  const author_title = String(formData.get("author_title") ?? "").trim();
  const author_company = String(formData.get("author_company") ?? "").trim();
  const rating = Number(formData.get("rating"));
  const text = String(formData.get("text") ?? "").trim();
  const relative_time_description = String(formData.get("relative_time_description") ?? "").trim();

  if (!author_name || !rating) {
    redirect(`${PATH}?error=${encodeURIComponent("Name and rating are required.")}`);
  }

  try {
    await apiFetch("/api/admin/reviews", {
      method: "POST",
      body: JSON.stringify({
        author_name,
        author_title: author_title || null,
        author_company: author_company || null,
        rating,
        text: text || null,
        relative_time_description: relative_time_description || null,
      }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Review added.")}`);
}

export async function deleteReviewAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  try {
    await apiFetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Review deleted.")}`);
}
