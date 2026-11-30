"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import { AdminUser, AdminUserBulkRoleResult } from "@/lib/types";

const ROLES: readonly AdminUser["role"][] = ["ADMIN", "INSTRUCTOR", "STUDENT"];

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") return body.detail;
  }
  return "Something went wrong. Please try again.";
}

/**
 * Where a drawer/full-page form should land afterwards. Only same-app
 * /admin/users paths are honoured (never an open redirect); anything else
 * falls back to the user's full page.
 */
function returnPath(formData: FormData, fallback: string): string {
  const raw = String(formData.get("return_to") ?? "");
  return raw.startsWith("/admin/users") && !raw.startsWith("//") ? raw : fallback;
}

function withParams(path: string, set: Record<string, string>, drop: string[] = []): string {
  const url = new URL(path, "http://internal");
  for (const key of [...drop, "error", "notice", "success"]) url.searchParams.delete(key);
  for (const [key, value] of Object.entries(set)) url.searchParams.set(key, value);
  const query = url.searchParams.toString();
  return query ? `${url.pathname}?${query}` : url.pathname;
}

export async function bulkChangeRoleAction(
  ids: string[],
  role: AdminUser["role"],
): Promise<AdminUserBulkRoleResult | { error: string }> {
  if (ids.length === 0 || !ROLES.includes(role)) return { error: "Pick at least one user and a role." };
  try {
    const result = await apiFetch<AdminUserBulkRoleResult>("/api/admin/users/bulk-role", {
      method: "POST",
      body: JSON.stringify({ user_ids: ids, role }),
    });
    revalidatePath("/admin/users");
    return result;
  } catch (err) {
    return { error: errorMessage(err) };
  }
}

export async function setUserRoleAction(id: string, formData: FormData) {
  const back = returnPath(formData, `/admin/users/${id}`);
  const role = String(formData.get("role") ?? "") as AdminUser["role"];
  if (!ROLES.includes(role)) redirect(withParams(back, { error: "Pick a valid role." }));

  let target: string;
  try {
    const result = await apiFetch<AdminUserBulkRoleResult>("/api/admin/users/bulk-role", {
      method: "POST",
      body: JSON.stringify({ user_ids: [id], role }),
    });
    target = result.skipped_self
      ? withParams(back, { error: "You can't change your own role." })
      : withParams(back, { notice: `Role changed to ${role.toLowerCase()}.` });
  } catch (err) {
    target = withParams(back, { error: errorMessage(err) });
  }
  revalidatePath("/admin/users");
  redirect(target);
}

export async function setCommunityBanAction(id: string, formData: FormData) {
  const back = returnPath(formData, `/admin/users/${id}`);
  const banned = formData.get("banned") === "true";
  // The UI disables this for the signed-in admin; enforce it here too (the
  // backend refuses as well) so a crafted post can't lock an admin out of
  // their own community moderation.
  const session = await requireRole("ADMIN");
  if (banned && id === session.userId) {
    redirect(withParams(back, { error: "You can't ban yourself from the community." }));
  }
  let target: string;
  try {
    await apiFetch<unknown>(`/api/admin/community/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ banned }),
    });
    target = withParams(back, {
      notice: banned ? "Banned from community." : "Community ban lifted.",
    });
  } catch (err) {
    target = withParams(back, { error: errorMessage(err) });
  }
  revalidatePath("/admin/users");
  revalidatePath("/admin/community/posts");
  redirect(target);
}

/** Delete from the list drawer: stays on the (filtered) list either way. */
export async function deleteUserFromDrawerAction(id: string, formData: FormData) {
  const back = returnPath(formData, "/admin/users");
  let target: string;
  try {
    await apiFetch<void>(`/api/admin/users/${id}`, { method: "DELETE" });
    target = withParams(back, { notice: "User deleted." }, ["user"]);
  } catch (err) {
    target = withParams(back, { error: errorMessage(err) });
  }
  revalidatePath("/admin/users");
  redirect(target);
}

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

/** Turns another account's two-step sign-in off (P6-07), e.g. lost phone. */
export async function resetUserTwoFactorAction(id: string) {
  await requireRole("ADMIN");
  try {
    await apiFetch<void>(`/api/admin/users/${id}/reset-2fa`, { method: "POST" });
  } catch (err) {
    let message = "Something went wrong. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`/admin/users/${id}?error=${encodeURIComponent(message)}`);
  }
  revalidatePath(`/admin/users/${id}`);
  redirect(
    `/admin/users/${id}?success=${encodeURIComponent("Two-step sign-in was reset. They can sign in with their password and set it up again.")}`,
  );
}
