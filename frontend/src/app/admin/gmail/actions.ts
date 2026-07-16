"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { GmailOAuthStatus } from "@/lib/types";

const PATH = "/admin/gmail";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

export async function connectGmailAction() {
  let url: string;
  try {
    const result = await apiFetch<{ url: string }>("/api/admin/gmail/authorize-url", {
      method: "POST",
    });
    url = result.url;
  } catch (err) {
    handleActionError(err);
  }

  redirect(url);
}

export async function toggleActiveAction(formData: FormData) {
  const isActive = formData.get("is_active") === "on";
  const fromName = String(formData.get("from_name") ?? "").trim();

  try {
    await apiFetch<GmailOAuthStatus>("/api/admin/gmail", {
      method: "PATCH",
      body: JSON.stringify({ is_active: isActive, from_name: fromName }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Settings saved.")}`);
}

export async function disconnectGmailAction() {
  try {
    await apiFetch<void>("/api/admin/gmail", { method: "DELETE" });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Gmail account disconnected.")}`);
}
