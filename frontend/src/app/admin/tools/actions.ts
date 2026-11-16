"use server";

import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Tool, ToolKind } from "@/lib/types";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`/admin/tools?error=${encodeURIComponent(message)}`);
}

export async function createToolAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const kind = String(formData.get("kind") ?? "TOOL") as ToolKind;
  if (!name) return;
  const iconUrl = String(formData.get("icon_url") ?? "").trim();

  try {
    await apiFetch<Tool>("/api/admin/tools", {
      method: "POST",
      body: JSON.stringify({ name, kind, icon_url: iconUrl || null }),
    });
  } catch (err) {
    handleActionError(err);
  }
  redirect("/admin/tools");
}

export async function updateToolAction(id: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const iconUrl = String(formData.get("icon_url") ?? "").trim();
  // Only CERT rows render these inputs; leave the fields untouched otherwise.
  const certFields = formData.has("exam_code")
    ? {
        exam_code: String(formData.get("exam_code") ?? "").trim() || null,
        level: String(formData.get("level") ?? "").trim() || null,
      }
    : {};

  try {
    await apiFetch<Tool>(`/api/admin/tools/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name: name || undefined, icon_url: iconUrl || null, ...certFields }),
    });
  } catch (err) {
    handleActionError(err);
  }
  redirect("/admin/tools");
}

export async function deleteToolAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/tools/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(err);
  }
  redirect("/admin/tools");
}
