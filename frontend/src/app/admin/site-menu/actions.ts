"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { SiteMenu } from "@/lib/types";

const PATH = "/admin/site-menu";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

function parseItems(formData: FormData): unknown[] {
  const raw = String(formData.get("items") ?? "[]");
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function updateSiteMenuAction(formData: FormData) {
  try {
    await apiFetch<SiteMenu>("/api/admin/site-menu", {
      method: "PUT",
      body: JSON.stringify({ items: parseItems(formData) }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Menu saved.")}`);
}
