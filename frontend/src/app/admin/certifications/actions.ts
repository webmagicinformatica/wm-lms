"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Certification, CertificationItem, CuratedListStatus, Tool } from "@/lib/types";
import { parseTagNames } from "@/lib/tags";
import { pathJobsPayload } from "@/lib/path-jobs-payload";

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

export async function bulkSetCertificationStatusAction(ids: string[], status: CuratedListStatus) {
  const result = await settleEach(ids, (id) =>
    apiFetch<Certification>(`/api/admin/certifications/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  );
  revalidatePath("/admin/certifications");
  return result;
}

export async function bulkDeleteCertificationsAction(ids: string[]) {
  const result = await settleEach(ids, (id) =>
    apiFetch<void>(`/api/admin/certifications/${id}`, { method: "DELETE" }),
  );
  revalidatePath("/admin/certifications");
  return result;
}

function editPath(id: string) {
  return `/admin/certifications/${id}/edit`;
}

function handleActionError(id: string | null, err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  const target = id ? editPath(id) : "/admin/certifications";
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

export async function createCertificationAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  let certification: Certification;
  try {
    certification = await apiFetch<Certification>("/api/admin/certifications", {
      method: "POST",
      body: JSON.stringify({ title }),
    });
  } catch (err) {
    handleActionError(null, err);
  }

  redirect(editPath(certification.id));
}

export async function updateCertificationAction(id: string, formData: FormData) {
  const categoryId = String(formData.get("category_id") ?? "");
  const payload = {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? "") || null,
    thumbnail_url: String(formData.get("thumbnail_url") ?? "") || null,
    category_id: categoryId || null,
    tag_names: parseTagNames(String(formData.get("tags") ?? "")),
    tool_names: parseTagNames(String(formData.get("tools") ?? "")),
    cert_names: parseTagNames(String(formData.get("certs") ?? "")),
  };

  try {
    await apiFetch<Certification>(`/api/admin/certifications/${id}`, {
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

function text(formData: FormData, name: string): string | null {
  return String(formData.get(name) ?? "").trim() || null;
}

function intOrNull(formData: FormData, name: string): number | null {
  const raw = String(formData.get(name) ?? "").trim();
  const n = Number.parseInt(raw, 10);
  return raw && Number.isFinite(n) ? n : null;
}

/** "Exam details" tab: exam facts, domains, and exam code/level on the linked certification tool. */
export async function updateCertificationExamAction(id: string, formData: FormData) {
  const payload = {
    exam_duration: text(formData, "exam_duration"),
    exam_questions: text(formData, "exam_questions"),
    exam_fee: text(formData, "exam_fee"),
    exam_delivery: text(formData, "exam_delivery"),
    official_url: text(formData, "official_url"),
    facts_checked_on: text(formData, "facts_checked_on"),
    practice_target_percent: intOrNull(formData, "practice_target_percent"),
    no_coding: formData.get("no_coding") === "on",
    exam_domains: jsonRows(formData, "exam_domains")
      .map((row) => {
        const weight = Number.parseInt(String(row.weight_percent ?? "").trim(), 10);
        return {
          name: String(row.name ?? "").trim(),
          weight_percent: Number.isFinite(weight) ? weight : null,
          course_id: String(row.course_id ?? "").trim() || null,
        };
      })
      .filter((row) => row.name),
  };
  const toolId = String(formData.get("exam_tool_id") ?? "");

  try {
    await apiFetch<Certification>(`/api/admin/certifications/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    if (toolId) {
      await apiFetch<Tool>(`/api/admin/tools/${toolId}`, {
        method: "PATCH",
        body: JSON.stringify({ exam_code: text(formData, "exam_code"), level: text(formData, "level") }),
      });
    }
  } catch (err) {
    handleActionError(id, err);
  }
  revalidatePath("/certifications", "layout");
  redirect(`${editPath(id)}?tab=exam`);
}

/** "Page content" tab: "Am I ready?" checklist and FAQs. */
export async function updateCertificationContentAction(id: string, formData: FormData) {
  const payload = {
    readiness_items: jsonRows(formData, "readiness_items")
      .map((row) => String(row.text ?? "").trim())
      .filter(Boolean),
    readiness_threshold: intOrNull(formData, "readiness_threshold"),
    faqs: jsonRows(formData, "faqs")
      .map((row) => ({ question: String(row.question ?? "").trim(), answer: String(row.answer ?? "").trim() }))
      .filter((row) => row.question && row.answer),
  };

  try {
    await apiFetch<Certification>(`/api/admin/certifications/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  revalidatePath("/certifications", "layout");
  redirect(`${editPath(id)}?tab=content`);
}

export async function updateCertificationItemStageAction(id: string, itemId: string, formData: FormData) {
  const stage = String(formData.get("stage") ?? "").trim();
  try {
    await apiFetch<CertificationItem>(`/api/admin/certifications/${id}/items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify({ stage: stage || null }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(`${editPath(id)}?tab=courses`);
}

export async function publishCertificationAction(id: string, status: "DRAFT" | "PUBLISHED") {
  try {
    await apiFetch<Certification>(`/api/admin/certifications/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function deleteCertificationAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/certifications/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect("/admin/certifications");
}

export async function addCertificationItemAction(id: string, formData: FormData) {
  const courseId = String(formData.get("course_id") ?? "");
  if (!courseId) return;

  try {
    await apiFetch<CertificationItem>(`/api/admin/certifications/${id}/items`, {
      method: "POST",
      body: JSON.stringify({ course_id: courseId }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function removeCertificationItemAction(id: string, itemId: string) {
  try {
    await apiFetch<void>(`/api/admin/certifications/${id}/items/${itemId}`, {
      method: "DELETE",
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function moveCertificationItemAction(
  id: string,
  items: CertificationItem[],
  itemId: string,
  direction: "up" | "down",
) {
  const index = items.findIndex((i) => i.id === itemId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= items.length) return;

  const reordered = [...items];
  [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];

  try {
    await apiFetch<void>(`/api/admin/certifications/${id}/items/reorder`, {
      method: "PATCH",
      body: JSON.stringify(reordered.map((item, i) => ({ id: item.id, order: i }))),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

/** "Jobs" tab (PATH-08/09): roles shown on the public page and job title keywords. */
export async function updateCertificationJobsAction(id: string, formData: FormData) {
  try {
    await apiFetch<Certification>(`/api/admin/certifications/${id}`, {
      method: "PATCH",
      body: JSON.stringify(pathJobsPayload(formData)),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  revalidatePath("/certifications", "layout");
  redirect(`${editPath(id)}?tab=jobs`);
}
