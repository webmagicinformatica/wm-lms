"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { AdminUser } from "@/lib/types";

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`/admin/users/new?error=${encodeURIComponent(message)}`);
}

export async function createUserAction(formData: FormData) {
  const payload = {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    phone_number: String(formData.get("phone_number") ?? "").trim(),
    role: String(formData.get("role") ?? "STUDENT"),
  };
  if (!payload.name || !payload.email || !payload.password || !payload.phone_number) return;

  try {
    await apiFetch<AdminUser>("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath("/admin/users");
  redirect("/admin/users");
}

export async function bulkDeleteUsersAction(ids: string[]) {
  const result = await settleEach(ids, (id) =>
    apiFetch<void>(`/api/admin/users/${id}`, { method: "DELETE" }),
  );
  revalidatePath("/admin/users");
  return result;
}

export async function resetUserPasswordAction(id: string, formData: FormData) {
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (newPassword.length < 8) {
    redirect(`/admin/users/${id}?error=${encodeURIComponent("Password must be at least 8 characters.")}`);
  }
  if (newPassword !== confirmPassword) {
    redirect(`/admin/users/${id}?error=${encodeURIComponent("Passwords do not match.")}`);
  }

  try {
    await apiFetch<void>(`/api/admin/users/${id}/reset-password`, {
      method: "POST",
      body: JSON.stringify({ new_password: newPassword }),
    });
  } catch (err) {
    let message = "Something went wrong. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`/admin/users/${id}?error=${encodeURIComponent(message)}`);
  }

  redirect(`/admin/users/${id}?success=${encodeURIComponent("Password has been reset.")}`);
}

export async function deleteUserAndRedirectAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/users/${id}`, { method: "DELETE" });
  } catch (err) {
    let message = "Something went wrong. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`/admin/users/${id}?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/admin/users");
  redirect("/admin/users");
}
