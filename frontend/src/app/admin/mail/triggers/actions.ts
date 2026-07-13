"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { EmailTrigger } from "@/lib/types";

function editPath(key: string) {
  return `/admin/mail/triggers/${key}`;
}

function handleActionError(path: string): (err: unknown) => never {
  return (err: unknown) => {
    let message = "Something went wrong. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${path}?error=${encodeURIComponent(message)}`);
  };
}

export async function toggleTriggerAction(key: string, nextEnabled: boolean) {
  try {
    await apiFetch<EmailTrigger>(`/api/admin/mail/triggers/${key}`, {
      method: "PATCH",
      body: JSON.stringify({ is_enabled: nextEnabled }),
    });
  } catch (err) {
    handleActionError("/admin/mail/triggers")(err);
  }

  revalidatePath("/admin/mail/triggers");
  redirect("/admin/mail/triggers");
}

export async function updateTriggerAction(key: string, formData: FormData) {
  const payload = {
    subject: String(formData.get("subject") ?? "").trim(),
    body_html: String(formData.get("body_html") ?? ""),
    is_enabled: formData.get("is_enabled") === "on",
  };

  try {
    await apiFetch<EmailTrigger>(`/api/admin/mail/triggers/${key}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(editPath(key))(err);
  }

  revalidatePath(editPath(key));
  revalidatePath("/admin/mail/triggers");
  redirect(`${editPath(key)}?success=${encodeURIComponent("Trigger saved.")}`);
}

export async function testTriggerAction(key: string, formData: FormData) {
  const toEmail = String(formData.get("to_email") ?? "").trim();

  try {
    await apiFetch<void>(`/api/admin/mail/triggers/${key}/test`, {
      method: "POST",
      body: JSON.stringify({ to_email: toEmail }),
    });
  } catch (err) {
    handleActionError(editPath(key))(err);
  }

  redirect(`${editPath(key)}?success=${encodeURIComponent(`Test email sent to ${toEmail}.`)}`);
}
