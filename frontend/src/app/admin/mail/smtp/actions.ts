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

// --- Azure Communication Services (top card) -------------------------------
// These return results instead of redirecting, so the client form keeps the
// unsaved values (and the access key never goes through a URL).

export type AcsInput = {
  endpoint: string;
  sender: string;
  auth_mode: "managed_identity" | "access_key";
  /** Access-key mode only; blank keeps the saved key. */
  access_key?: string | null;
};

type AcsResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

function acsFail(err: unknown, fallback: string): { ok: false; error: string } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return { ok: false, error: detail };
  }
  return { ok: false, error: fallback };
}

export async function saveAcsAction(input: AcsInput): Promise<AcsResult> {
  try {
    await apiFetch("/api/admin/mail/acs", { method: "PUT", body: JSON.stringify(input) });
  } catch (err) {
    return acsFail(err, "Couldn't save the Azure settings.");
  }
  revalidatePath(PATH);
  return { ok: true, data: null };
}

export async function testAcsAction(
  input: AcsInput & { to_email: string },
): Promise<AcsResult<{ ok: boolean; message: string }>> {
  try {
    const data = await apiFetch<{ ok: boolean; message: string }>("/api/admin/mail/acs/test", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return { ok: true, data };
  } catch (err) {
    return acsFail(err, "Couldn't run the test.");
  }
}

export async function disableAcsAction(): Promise<AcsResult> {
  try {
    await apiFetch("/api/admin/mail/acs/disable", { method: "POST" });
  } catch (err) {
    return acsFail(err, "Couldn't switch back to the server settings.");
  }
  revalidatePath(PATH);
  return { ok: true, data: null };
}
