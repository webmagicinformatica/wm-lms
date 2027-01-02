"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { CuratedListStatus, LearningPath, LearningPathItem } from "@/lib/types";
import { parseTagNames } from "@/lib/tags";
import { pathJobsPayload } from "@/lib/path-jobs-payload";

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

export async function bulkSetLearningPathStatusAction(ids: string[], status: CuratedListStatus) {
  const result = await settleEach(ids, (id) =>
    apiFetch<LearningPath>(`/api/admin/learning-paths/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  );
  revalidatePath("/admin/learning-paths");
  return result;
}

export async function bulkDeleteLearningPathsAction(ids: string[]) {
  const result = await settleEach(ids, (id) =>
    apiFetch<void>(`/api/admin/learning-paths/${id}`, { method: "DELETE" }),
  );
  revalidatePath("/admin/learning-paths");
  return result;
}

function editPath(id: string) {
  return `/admin/learning-paths/${id}/edit`;
}

function handleActionError(id: string | null, err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  const target = id ? editPath(id) : "/admin/learning-paths";
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

export async function createLearningPathAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const kind = String(formData.get("kind") ?? "TECHNOLOGY");

  let path: LearningPath;
  try {
    path = await apiFetch<LearningPath>("/api/admin/learning-paths", {
      method: "POST",
      body: JSON.stringify({ title, kind }),
    });
  } catch (err) {
    handleActionError(null, err);
  }

  redirect(editPath(path.id));
}

export async function updateLearningPathAction(id: string, formData: FormData) {
  const categoryId = String(formData.get("category_id") ?? "");
  const payload = {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? "") || null,
    thumbnail_url: String(formData.get("thumbnail_url") ?? "") || null,
    kind: String(formData.get("kind") ?? "") || undefined,
    category_id: categoryId || null,
    tag_names: parseTagNames(String(formData.get("tags") ?? "")),
    tool_names: parseTagNames(String(formData.get("tools") ?? "")),
    cert_names: parseTagNames(String(formData.get("certs") ?? "")),
  };

  try {
    await apiFetch<LearningPath>(`/api/admin/learning-paths/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }

  redirect(editPath(id));
}

function jsonRows(formData: FormData, name: string): Record<string, unknown>[] {
  try {
    const parsed = JSON.parse(String(formData.get(name) ?? "[]"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function updateLearningPathContentAction(id: string, formData: FormData) {
  const payload = {
    outcomes: jsonRows(formData, "outcomes")
      .map((row) => String(row.text ?? "").trim())
      .filter(Boolean),
    audience: String(formData.get("audience") ?? "").trim() || null,
    prerequisites: String(formData.get("prerequisites") ?? "").trim() || null,
    faqs: jsonRows(formData, "faqs")
      .map((row) => ({ question: String(row.question ?? "").trim(), answer: String(row.answer ?? "").trim() }))
      .filter((row) => row.question && row.answer),
  };

  try {
    await apiFetch<LearningPath>(`/api/admin/learning-paths/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  revalidatePath("/learning-paths", "layout");
  redirect(`${editPath(id)}?tab=content`);
}

export async function updateLearningPathItemStageAction(id: string, itemId: string, formData: FormData) {
  const stage = String(formData.get("stage") ?? "").trim();
  try {
    await apiFetch<LearningPathItem>(`/api/admin/learning-paths/${id}/items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify({ stage: stage || null }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(`${editPath(id)}?tab=courses`);
}

export async function publishLearningPathAction(id: string, status: "DRAFT" | "PUBLISHED") {
  try {
    await apiFetch<LearningPath>(`/api/admin/learning-paths/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function deleteLearningPathAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/learning-paths/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect("/admin/learning-paths");
}

export async function addLearningPathItemAction(id: string, formData: FormData) {
  const courseId = String(formData.get("course_id") ?? "");
  if (!courseId) return;

  try {
    await apiFetch<LearningPathItem>(`/api/admin/learning-paths/${id}/items`, {
      method: "POST",
      body: JSON.stringify({ course_id: courseId }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function removeLearningPathItemAction(id: string, itemId: string) {
  try {
    await apiFetch<void>(`/api/admin/learning-paths/${id}/items/${itemId}`, {
      method: "DELETE",
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function moveLearningPathItemAction(
  id: string,
  items: LearningPathItem[],
  itemId: string,
  direction: "up" | "down",
) {
  const index = items.findIndex((i) => i.id === itemId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= items.length) return;

  const reordered = [...items];
  [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];

  try {
    await apiFetch<void>(`/api/admin/learning-paths/${id}/items/reorder`, {
      method: "PATCH",
      body: JSON.stringify(reordered.map((item, i) => ({ id: item.id, order: i }))),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

/** "Price" tab (CP-03): the whole career track in one payment; empty stops selling it. */
export async function updateLearningPathPriceAction(id: string, formData: FormData) {
  const price = String(formData.get("price") ?? "").trim();
  try {
    await apiFetch<LearningPath>(`/api/admin/learning-paths/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ price: price || null }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  revalidatePath("/learning-paths", "layout");
  redirect(`${editPath(id)}?tab=price`);
}

/** "Jobs" tab (PATH-08/09): roles shown on the public page and job title keywords. */
export async function updateLearningPathJobsAction(id: string, formData: FormData) {
  try {
    await apiFetch<LearningPath>(`/api/admin/learning-paths/${id}`, {
      method: "PATCH",
      body: JSON.stringify(pathJobsPayload(formData)),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  revalidatePath("/learning-paths", "layout");
  redirect(`${editPath(id)}?tab=jobs`);
}
