"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { CertificateAdmin, CertificateStatus } from "@/lib/types";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`/admin/certificates?error=${encodeURIComponent(message)}`);
}

export async function setCertificateStatusAction(
  id: string,
  status: CertificateStatus,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await apiFetch<CertificateAdmin>(`/api/admin/certificates/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    const message =
      err instanceof ApiError && err.body && typeof (err.body as { detail?: unknown }).detail === "string"
        ? ((err.body as { detail: string }).detail)
        : "Something went wrong. Please try again.";
    return { ok: false, error: message };
  }
  revalidatePath("/admin/certificates");
  return { ok: true };
}

export async function deleteCertificateAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await apiFetch<void>(`/api/admin/certificates/${id}`, { method: "DELETE" });
  } catch (err) {
    const message =
      err instanceof ApiError && err.body && typeof (err.body as { detail?: unknown }).detail === "string"
        ? ((err.body as { detail: string }).detail)
        : "Something went wrong. Please try again.";
    return { ok: false, error: message };
  }
  revalidatePath("/admin/certificates");
  return { ok: true };
}

export async function issueCertificateAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const courseId = String(formData.get("course_id") ?? "");
  const classroomId = String(formData.get("classroom_id") ?? "");
  if (!email || (!courseId && !classroomId)) return;

  try {
    await apiFetch<CertificateAdmin>("/api/admin/certificates/issue", {
      method: "POST",
      body: JSON.stringify({
        email,
        course_id: courseId || null,
        classroom_id: courseId ? null : classroomId || null,
      }),
    });
  } catch (err) {
    handleActionError(err);
  }
  redirect("/admin/certificates");
}
