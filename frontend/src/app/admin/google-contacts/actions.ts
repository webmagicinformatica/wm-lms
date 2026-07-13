"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { GoogleContactsStatus } from "@/lib/types";

const PATH = "/admin/google-contacts";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

export async function connectGoogleContactsAction() {
  let url: string;
  try {
    const result = await apiFetch<{ url: string }>("/api/admin/google-contacts/authorize-url", {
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

  try {
    await apiFetch<GoogleContactsStatus>("/api/admin/google-contacts", {
      method: "PATCH",
      body: JSON.stringify({ is_active: isActive }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Settings saved.")}`);
}

export async function disconnectGoogleContactsAction() {
  try {
    await apiFetch<void>("/api/admin/google-contacts", { method: "DELETE" });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Google account disconnected.")}`);
}
