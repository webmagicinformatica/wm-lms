"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import {
  Classroom,
  ClassroomBatch,
  ClassroomItem,
  ClassroomStatus,
  ClassroomTestimonial,
} from "@/lib/types";
import { parseTagNames } from "@/lib/tags";

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

export async function bulkSetClassroomStatusAction(ids: string[], status: ClassroomStatus) {
  const result = await settleEach(ids, (id) =>
    apiFetch<Classroom>(`/api/admin/classrooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  );
  revalidatePath("/admin/classrooms");
  return result;
}

export async function bulkDeleteClassroomsAction(ids: string[]) {
  const result = await settleEach(ids, (id) => apiFetch<void>(`/api/admin/classrooms/${id}`, { method: "DELETE" }));
  revalidatePath("/admin/classrooms");
  return result;
}

function editPath(id: string) {
  return `/admin/classrooms/${id}/edit`;
}

function handleActionError(id: string | null, err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  const target = id ? editPath(id) : "/admin/classrooms";
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

export async function createClassroomAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const price = String(formData.get("price") ?? "0");

  let classroom: Classroom;
  try {
    classroom = await apiFetch<Classroom>("/api/admin/classrooms", {
      method: "POST",
      body: JSON.stringify({ title, price }),
    });
  } catch (err) {
    handleActionError(null, err);
  }

  redirect(editPath(classroom.id));
}

export async function updateClassroomAction(id: string, formData: FormData) {
  const categoryId = String(formData.get("category_id") ?? "");
  const payload = {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? "") || null,
    thumbnail_url: String(formData.get("thumbnail_url") ?? "") || null,
    price: String(formData.get("price") ?? "0"),
    currency: String(formData.get("currency") ?? "INR"),
    category_id: categoryId || null,
    tag_names: parseTagNames(String(formData.get("tags") ?? "")),
    tool_names: parseTagNames(String(formData.get("tools") ?? "")),
    cert_names: parseTagNames(String(formData.get("certs") ?? "")),
    certificate_enabled: formData.get("certificate_enabled") === "on",
  };

  try {
    await apiFetch<Classroom>(`/api/admin/classrooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }

  redirect(editPath(id));
}

export async function publishClassroomAction(id: string, status: "DRAFT" | "PUBLISHED") {
  try {
    await apiFetch<Classroom>(`/api/admin/classrooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function deleteClassroomAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/classrooms/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect("/admin/classrooms");
}

// --- Bundled courses ---

export async function addClassroomItemAction(id: string, formData: FormData) {
  const courseId = String(formData.get("course_id") ?? "");
  if (!courseId) return;

  try {
    await apiFetch<ClassroomItem>(`/api/admin/classrooms/${id}/items`, {
      method: "POST",
      body: JSON.stringify({ course_id: courseId }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function removeClassroomItemAction(id: string, itemId: string) {
  try {
    await apiFetch<void>(`/api/admin/classrooms/${id}/items/${itemId}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function moveClassroomItemAction(
  id: string,
  items: ClassroomItem[],
  itemId: string,
  direction: "up" | "down",
) {
  const index = items.findIndex((i) => i.id === itemId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= items.length) return;

  const reordered = [...items];
  [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];

  try {
    await apiFetch<void>(`/api/admin/classrooms/${id}/items/reorder`, {
      method: "PATCH",
      body: JSON.stringify(reordered.map((item, i) => ({ id: item.id, order: i }))),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

// --- Batches ---

export async function createClassroomBatchAction(id: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const deliveryMode = String(formData.get("delivery_mode") ?? "ONLINE");
  const startDate = String(formData.get("start_date") ?? "");
  if (!title || !startDate) return;

  const payload: Record<string, unknown> = {
    title,
    delivery_mode: deliveryMode,
    start_date: new Date(startDate).toISOString(),
  };
  if (deliveryMode === "OFFLINE") {
    payload.location = String(formData.get("location") ?? "") || null;
  }
  const maxSeats = String(formData.get("max_seats") ?? "").trim();
  payload.max_seats = maxSeats ? Number(maxSeats) : null;

  try {
    await apiFetch<ClassroomBatch>(`/api/admin/classrooms/${id}/batches`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function updateClassroomBatchStatusAction(
  id: string,
  batchId: string,
  status: "SCHEDULED" | "ONGOING" | "COMPLETED" | "CANCELLED",
) {
  try {
    await apiFetch<ClassroomBatch>(`/api/admin/classroom-batches/${batchId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function deleteClassroomBatchAction(id: string, batchId: string) {
  try {
    await apiFetch<void>(`/api/admin/classroom-batches/${batchId}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

// --- Marketing copy ---

function linesOf(formData: FormData, name: string): string[] {
  return String(formData.get(name) ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function updateClassroomMarketingAction(id: string, formData: FormData) {
  const rating = String(formData.get("rating") ?? "").trim();
  const ratingCount = String(formData.get("rating_count") ?? "").trim();
  const learnersCount = String(formData.get("learners_count") ?? "").trim();
  const payload = {
    duration_text: String(formData.get("duration_text") ?? "").trim() || null,
    rating: rating || null,
    rating_count: ratingCount ? Number(ratingCount) : null,
    learners_count: learnersCount ? Number(learnersCount) : null,
    highlights: linesOf(formData, "highlights"),
    who_this_is_for: linesOf(formData, "who_this_is_for"),
    prerequisites: linesOf(formData, "prerequisites"),
    skills_covered: linesOf(formData, "skills_covered"),
  };

  try {
    await apiFetch<Classroom>(`/api/admin/classrooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

// --- Stats & social proof ---

function jsonRows(formData: FormData, name: string): unknown[] {
  const raw = String(formData.get(name) ?? "[]");
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function updateClassroomStatsAction(id: string, formData: FormData) {
  const installmentAmount = String(formData.get("installment_amount") ?? "").trim();
  const installmentMonths = String(formData.get("installment_months") ?? "").trim();
  const payload = {
    hero_stats: jsonRows(formData, "hero_stats"),
    market_stats: jsonRows(formData, "market_stats"),
    batch_profile: jsonRows(formData, "batch_profile"),
    career_support_features: jsonRows(formData, "career_support_features"),
    faqs: jsonRows(formData, "faqs"),
    financing_note: String(formData.get("financing_note") ?? "").trim() || null,
    installment_amount: installmentAmount || null,
    installment_months: installmentMonths ? Number(installmentMonths) : null,
  };

  try {
    await apiFetch<Classroom>(`/api/admin/classrooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

// --- Companies (hiring/financing partner logos) ---

export async function updateClassroomCompaniesAction(id: string, formData: FormData) {
  const payload = { company_ids: formData.getAll("company_ids").map(String) };

  try {
    await apiFetch<Classroom>(`/api/admin/classrooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

// --- Content file (brochure) ---

export async function updateClassroomContentFileAction(id: string, formData: FormData) {
  const payload = {
    brochure_file_url: String(formData.get("brochure_file_url") ?? "").trim() || null,
    brochure_file_name: String(formData.get("brochure_file_name") ?? "").trim() || null,
  };

  try {
    await apiFetch<Classroom>(`/api/admin/classrooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

// --- Lead form attachment ---

export async function updateClassroomLeadFormAction(id: string, formData: FormData) {
  const payload = { lead_form_id: String(formData.get("lead_form_id") ?? "").trim() || null };

  try {
    await apiFetch<Classroom>(`/api/admin/classrooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

// --- Testimonials ---

export async function addClassroomTestimonialAction(id: string, formData: FormData) {
  const authorName = String(formData.get("author_name") ?? "").trim();
  const quote = String(formData.get("quote") ?? "").trim();
  if (!authorName || !quote) return;

  const payload = {
    author_name: authorName,
    author_title: String(formData.get("author_title") ?? "").trim() || null,
    author_company: String(formData.get("author_company") ?? "").trim() || null,
    photo_url: String(formData.get("photo_url") ?? "").trim() || null,
    quote,
  };

  try {
    await apiFetch<ClassroomTestimonial>(`/api/admin/classrooms/${id}/testimonials`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function updateClassroomTestimonialAction(
  id: string,
  testimonialId: string,
  formData: FormData,
) {
  const payload = {
    author_name: String(formData.get("author_name") ?? "").trim(),
    author_title: String(formData.get("author_title") ?? "").trim() || null,
    author_company: String(formData.get("author_company") ?? "").trim() || null,
    photo_url: String(formData.get("photo_url") ?? "").trim() || null,
    quote: String(formData.get("quote") ?? "").trim(),
  };

  try {
    await apiFetch<ClassroomTestimonial>(
      `/api/admin/classrooms/${id}/testimonials/${testimonialId}`,
      { method: "PATCH", body: JSON.stringify(payload) },
    );
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function removeClassroomTestimonialAction(id: string, testimonialId: string) {
  try {
    await apiFetch<void>(`/api/admin/classrooms/${id}/testimonials/${testimonialId}`, {
      method: "DELETE",
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function moveClassroomTestimonialAction(
  id: string,
  items: ClassroomTestimonial[],
  itemId: string,
  direction: "up" | "down",
) {
  const index = items.findIndex((i) => i.id === itemId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= items.length) return;

  const reordered = [...items];
  [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];

  try {
    await apiFetch<void>(`/api/admin/classrooms/${id}/testimonials/reorder`, {
      method: "PATCH",
      body: JSON.stringify(reordered.map((item, i) => ({ id: item.id, order: i }))),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}
