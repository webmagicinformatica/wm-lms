"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { GoogleCalendarStatus } from "@/lib/types";

const PATH = "/admin/google-calendar";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

export async function connectGoogleCalendarAction() {
  let url: string;
  try {
    const result = await apiFetch<{ url: string }>("/api/admin/google-calendar/authorize-url", {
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
  const ccEmail = String(formData.get("cc_email") ?? "").trim();
  const instructorEventTitle = String(formData.get("instructor_event_title") ?? "").trim();
  const advisorEventTitle = String(formData.get("advisor_event_title") ?? "").trim();

  try {
    await apiFetch<GoogleCalendarStatus>("/api/admin/google-calendar", {
      method: "PATCH",
      body: JSON.stringify({
        is_active: isActive,
        cc_email: ccEmail || null,
        instructor_event_title: instructorEventTitle || "1:1 session with {{instructor_name}}",
        advisor_event_title: advisorEventTitle || "Advisor call with {{name}}",
      }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Settings saved.")}`);
}

export async function disconnectGoogleCalendarAction() {
  try {
    await apiFetch<void>("/api/admin/google-calendar", { method: "DELETE" });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Google account disconnected.")}`);
}
