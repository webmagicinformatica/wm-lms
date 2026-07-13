"use server";

import { revalidatePath } from "next/cache";

import { ApiError, apiFetch } from "@/lib/api-client";
import { Enrollment, EnrollmentSource, EnrollmentStatus, ManualPaymentMethod, Order } from "@/lib/types";

export type EnrollmentEdit = {
  course_id?: string;
  email?: string;
  source?: EnrollmentSource;
  status?: EnrollmentStatus;
};

function apiErrorDetail(err: unknown, fallback: string): string {
  if (err instanceof ApiError && err.body && typeof err.body === "object" && "detail" in err.body) {
    const detail = (err.body as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
  }
  return fallback;
}

export async function recordManualPaymentAction(formData: FormData) {
  const courseId = String(formData.get("course_id") ?? "");
  const email = String(formData.get("email") ?? "").trim();
  const amount = String(formData.get("amount") ?? "0");
  const method = String(formData.get("method") ?? "CASH") as ManualPaymentMethod;
  const referenceNote = String(formData.get("reference_note") ?? "") || null;

  if (!courseId || !email) return;

  await apiFetch<Order>("/api/admin/manual-payments", {
    method: "POST",
    body: JSON.stringify({
      course_id: courseId,
      email,
      amount,
      method,
      reference_note: referenceNote,
    }),
  });

  revalidatePath("/admin/enrollments");
}

export async function deleteEnrollmentAction(enrollmentId: string) {
  await apiFetch<void>(`/api/admin/enrollments/${enrollmentId}`, { method: "DELETE" });
  revalidatePath("/admin/enrollments");
}

export async function updateEnrollmentAction(
  enrollmentId: string,
  edit: EnrollmentEdit,
): Promise<{ error: string | null }> {
  try {
    await apiFetch<Enrollment>(`/api/admin/enrollments/${enrollmentId}`, {
      method: "PATCH",
      body: JSON.stringify(edit),
    });
  } catch (err) {
    return { error: apiErrorDetail(err, "Failed to update enrollment.") };
  }
  revalidatePath("/admin/enrollments");
  return { error: null };
}

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

export async function bulkDeleteEnrollmentsAction(ids: string[]) {
  const result = await settleEach(ids, (id) =>
    apiFetch<void>(`/api/admin/enrollments/${id}`, { method: "DELETE" }),
  );
  revalidatePath("/admin/enrollments");
  return result;
}

// Only non-empty fields in `edit` are sent, so a bulk edit can update a
// single field (e.g. just status) across every selected enrollment without
// touching the rest -- each row is patched independently server-side, so
// partial failures (e.g. one row's move would collide with an existing
// enrollment) don't block the rest.
export async function bulkUpdateEnrollmentsAction(ids: string[], edit: EnrollmentEdit) {
  const result = await settleEach(ids, (id) =>
    apiFetch<Enrollment>(`/api/admin/enrollments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(edit),
    }),
  );
  revalidatePath("/admin/enrollments");
  return result;
}
