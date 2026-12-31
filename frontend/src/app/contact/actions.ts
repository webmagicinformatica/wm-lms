"use server";

import { apiFetch, ApiError } from "@/lib/api-client";

export type ContactFormState = {
  success: boolean;
  error: string | null;
};

type ContactMessage = { id: string; name: string; email: string; message: string; created_at: string };

/** Deliberately does not require login: anyone reaching the marketing site
 * can send a message. */
export async function submitContactAction(
  _prevState: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  // CF-01 spam guard: the Turnstile token and the hidden trap field; the backend decides.
  const captchaToken = String(formData.get("captcha_token") ?? "") || null;
  const leaveBlank = String(formData.get("leave_blank") ?? "") || null;

  if (!name || !email || !subject || !message) {
    return { success: false, error: "Name, email, subject, and message are required." };
  }

  try {
    await apiFetch<ContactMessage>("/api/contact", {
      method: "POST",
      body: JSON.stringify({
        name,
        email,
        message: `[${subject}] ${message}`,
        captcha_token: captchaToken,
        leave_blank: leaveBlank,
      }),
    });
  } catch (err) {
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") return { success: false, error: body.detail };
    }
    return { success: false, error: "Something went wrong. Please try again." };
  }

  return { success: true, error: null };
}
