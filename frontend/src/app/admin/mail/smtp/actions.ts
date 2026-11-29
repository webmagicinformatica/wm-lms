"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { SmtpSettings } from "@/lib/types";

const PATH = "/admin/mail/smtp";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

export async function updateSmtpSettingsAction(formData: FormData) {
  const password = String(formData.get("password") ?? "").trim();

  const payload: Record<string, unknown> = {
    provider: formData.get("provider"),
    host: String(formData.get("host") ?? "").trim(),
    port: Number(formData.get("port")),
    username: String(formData.get("username") ?? "").trim(),
    encryption: formData.get("encryption"),
    from_email: String(formData.get("from_email") ?? "").trim(),
    from_name: String(formData.get("from_name") ?? "").trim(),
    is_active: formData.get("is_active") === "on",
  };
  if (password) payload.password = password;
  // In Azure mode Notify email has its own form, so the backup form omits it;
  // only send it when the field was on the submitted form.
  if (formData.has("notify_email")) payload.notify_email = String(formData.get("notify_email") ?? "").trim();

  try {
    await apiFetch<SmtpSettings>("/api/admin/mail/smtp", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Email settings saved.")}`);
}

/** Saves only Notify email (the reply-to); the backend PUT is a partial
 * update, so every other SMTP field stays as it is. */
export async function updateNotifyEmailAction(formData: FormData) {
  try {
    await apiFetch<SmtpSettings>("/api/admin/mail/smtp", {
      method: "PUT",
      body: JSON.stringify({ notify_email: String(formData.get("notify_email") ?? "").trim() }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Email settings saved.")}`);
}

export async function testSmtpAction(formData: FormData) {
  const toEmail = String(formData.get("to_email") ?? "").trim();

  try {
    await apiFetch<void>("/api/admin/mail/smtp/test", {
      method: "POST",
      body: JSON.stringify({ to_email: toEmail }),
    });
  } catch (err) {
    handleActionError(err);
  }

  redirect(`${PATH}?success=${encodeURIComponent(`Test email sent to ${toEmail}.`)}`);
}
