"use server";

import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { parseTagNames } from "@/lib/tags";
import { StudentProfile, UploadKind, UploadResponse } from "@/lib/types";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`/student/profile?error=${encodeURIComponent(message)}`);
}

export async function updateProfileAction(formData: FormData) {
  const payload = {
    avatar_url: String(formData.get("avatar_url") ?? "").trim() || null,
    headline: String(formData.get("headline") ?? "").trim() || null,
    resume_url: String(formData.get("resume_url") ?? "").trim() || null,
    resume_file_name: String(formData.get("resume_file_name") ?? "").trim() || null,
    linkedin_url: String(formData.get("linkedin_url") ?? "").trim() || null,
    portfolio_url: String(formData.get("portfolio_url") ?? "").trim() || null,
    skill_names: parseTagNames(String(formData.get("skills") ?? "")),
  };

  try {
    await apiFetch<StudentProfile>("/api/student/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(err);
  }

  redirect("/student/profile");
}

// Thin wrapper kept separate from instructor/courses/actions.ts so this
// student-facing page doesn't import an instructor-scoped module.
export async function getStudentUploadUrlAction(
  fileName: string,
  contentType: string,
  kind: UploadKind = "CV",
) {
  return apiFetch<UploadResponse>("/api/uploads/presign", {
    method: "POST",
    body: JSON.stringify({ file_name: fileName, content_type: contentType, kind }),
  });
}

const SECURITY_PATH = "/student/profile?tab=security";

export async function changePasswordAction(formData: FormData) {
  const currentPassword = String(formData.get("current_password") ?? "").trim();
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (newPassword !== confirmPassword) {
    redirect(`${SECURITY_PATH}&error=${encodeURIComponent("New passwords do not match.")}`);
  }

  try {
    await apiFetch<void>("/api/auth/me/password", {
      method: "PATCH",
      body: JSON.stringify({
        current_password: currentPassword || null,
        new_password: newPassword,
      }),
    });
  } catch (err) {
    let message = "Something went wrong. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${SECURITY_PATH}&error=${encodeURIComponent(message)}`);
  }

  redirect(`${SECURITY_PATH}&success=${encodeURIComponent("Your password has been updated.")}`);
}
