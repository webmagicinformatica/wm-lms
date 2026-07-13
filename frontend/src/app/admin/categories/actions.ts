"use server";

import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Category } from "@/lib/types";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`/admin/categories?error=${encodeURIComponent(message)}`);
}

export async function createCategoryAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const parentId = String(formData.get("parent_id") ?? "");

  try {
    await apiFetch<Category>("/api/admin/categories", {
      method: "POST",
      body: JSON.stringify({ name, parent_id: parentId || null }),
    });
  } catch (err) {
    handleActionError(err);
  }
  redirect("/admin/categories");
}

export async function deleteCategoryAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/categories/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(err);
  }
  redirect("/admin/categories");
}
