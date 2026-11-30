"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { setAuthCookies } from "@/lib/auth-cookies";
import { parseTagNames } from "@/lib/tags";
import {
  NotificationPreferences,
  StudentProfile,
  TokenPair,
  UploadKind,
  UploadResponse,
  User,
} from "@/lib/types";

export type ProfileTab = "profile" | "career" | "security" | "notifications";

function tabPath(tab: ProfileTab, params: Record<string, string> = {}): string {
  const search = new URLSearchParams(tab === "profile" ? params : { tab, ...params });
  const qs = search.toString();
  return qs ? `/student/profile?${qs}` : "/student/profile";
}

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") return body.detail;
    // FastAPI validation errors: [{ msg: "..." }, ...]
    if (body && Array.isArray(body.detail) && typeof body.detail[0]?.msg === "string") {
      return String(body.detail[0].msg).replace(/^Value error, /, "");
    }
  }
  return "Something went wrong. Please try again.";
}

function handleActionError(err: unknown, tab: ProfileTab = "profile"): never {
  redirect(tabPath(tab, { error: errorMessage(err) }));
}

/** Only the fields this form actually submitted -- the Profile and Career
 * tabs each submit part of the student profile, and a field a form doesn't
 * contain must not be cleared. (A disabled input, like the CV URL for a
 * non-Premium student, isn't submitted either.) */
function optionalText(formData: FormData, name: string): Record<string, string | null> {
  if (!formData.has(name)) return {};
  return { [name]: String(formData.get(name) ?? "").trim() || null };
}

export async function updateProfileAction(formData: FormData) {
  const payload: Record<string, unknown> = {
    ...optionalText(formData, "avatar_url"),
    ...optionalText(formData, "headline"),
    ...optionalText(formData, "resume_url"),
    ...optionalText(formData, "resume_file_name"),
    ...optionalText(formData, "linkedin_url"),
    ...optionalText(formData, "portfolio_url"),
  };
  // The Career form always renders the skills input, so an emptied field
  // arrives as "" and clears the skills. Only a form without that input
  // (e.g. the Profile tab) leaves them untouched.
  if (formData.has("skills")) {
    payload.skill_names = parseTagNames(String(formData.get("skills") ?? ""));
  }

  try {
    await apiFetch<StudentProfile>("/api/student/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(err, "career");
  }

  redirect(tabPath("career", { success: "Career profile saved." }));
}

/** Profile tab: photo (stored on the student profile), name and phone. */
export async function updatePersonalDetailsAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone_number") ?? "").trim();
  const currentPhone = String(formData.get("current_phone_number") ?? "").trim();

  if (!name) {
    redirect(tabPath("profile", { error: "Enter your full name." }));
  }
  if (!phone) {
    redirect(tabPath("profile", { error: "Enter a valid mobile number." }));
  }

  // Phone first: it is the change most likely to be rejected (invalid, or
  // already on another account), and nothing else has been saved yet if it
  // is -- so the error is accurate.
  if (phone !== currentPhone) {
    try {
      // Changing the phone reissues tokens (they carry the phone-gate claim).
      const tokens = await apiFetch<TokenPair>("/api/auth/me/phone", {
        method: "PATCH",
        body: JSON.stringify({ phone_number: phone }),
      });
      await setAuthCookies(tokens);
    } catch (err) {
      handleActionError(err, "profile");
    }
  }

  try {
    await Promise.all([
      apiFetch<User>("/api/auth/me", { method: "PATCH", body: JSON.stringify({ name }) }),
      formData.has("avatar_url")
        ? apiFetch<StudentProfile>("/api/student/profile", {
            method: "PATCH",
            body: JSON.stringify(optionalText(formData, "avatar_url")),
          })
        : Promise.resolve(null),
    ]);
  } catch (err) {
    const message = errorMessage(err);
    redirect(
      tabPath("profile", {
        error:
          phone !== currentPhone
            ? `Your mobile number was saved, but your name or photo wasn't: ${message}`
            : message,
      }),
    );
  }

  redirect(tabPath("profile", { success: "Your details have been saved." }));
}

// Thin wrapper kept separate from instructor/courses/actions.ts so this
// student-facing page doesn't import an instructor-scoped module.
export async function getStudentUploadUrlAction(
  fileName: string,
  contentType: string,
  kind: UploadKind = "CV",
) {
  return apiFetch<UploadResponse>("/api/uploads/presign", {
    method: "POST",
    body: JSON.stringify({ file_name: fileName, content_type: contentType, kind }),
  });
}

export async function changePasswordAction(formData: FormData) {
  const currentPassword = String(formData.get("current_password") ?? "").trim();
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (newPassword !== confirmPassword) {
    redirect(tabPath("security", { error: "New passwords do not match." }));
  }

  try {
    await apiFetch<void>("/api/auth/me/password", {
      method: "PATCH",
      body: JSON.stringify({
        current_password: currentPassword || null,
        new_password: newPassword,
      }),
    });
  } catch (err) {
    handleActionError(err, "security");
  }

  redirect(tabPath("security", { success: "Your password has been updated." }));
}

export async function updateNotificationPreferencesAction(formData: FormData) {
  // Unchecked checkboxes aren't submitted, so every preference is sent
  // explicitly: present = on, absent = off.
  const payload: Partial<NotificationPreferences> = {
    reminders_push: formData.has("reminders_push"),
    reminders_email: formData.has("reminders_email"),
    new_courses_push: formData.has("new_courses_push"),
    announcements_push: formData.has("announcements_push"),
  };
  // The Premium rows are only on the form for Premium members; leave the
  // saved choices alone for everyone else.
  if (formData.has("premium_section")) {
    payload.premium_tips_email = formData.has("premium_tips_email");
    payload.premium_value_alerts = formData.has("premium_value_alerts");
    payload.premium_expiry_reminders = formData.has("premium_expiry_reminders");
  }

  try {
    await apiFetch<NotificationPreferences>("/api/me/notification-preferences", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(err, "notifications");
  }

  redirect(tabPath("notifications", { success: "Notification preferences saved." }));
}

export async function sendTestNotificationAction() {
  try {
    await apiFetch<void>("/api/me/notifications/test", { method: "POST" });
  } catch (err) {
    handleActionError(err, "notifications");
  }

  redirect(tabPath("notifications", { success: "Test notification sent to your subscribed browsers." }));
}

/** Account & security → Premium: stop monthly auto-pay (P7). Razorpay takes
 * no more payments; Premium stays on until the date already paid for. */
export async function cancelPremiumAutopayProfileAction() {
  let until: string | null = null;
  try {
    const status = await apiFetch<{ autopay: { paid_until: string | null } | null }>("/api/premium/autopay/cancel", {
      method: "POST",
    });
    until = status.autopay?.paid_until ?? null;
  } catch (err) {
    handleActionError(err, "security");
  }
  revalidatePath("/premium");
  const date = until
    ? new Date(until).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
    : null;
  redirect(
    tabPath("security", {
      success: `Auto-pay is cancelled. Nothing more will be charged${date ? `, and you keep Premium until ${date}` : ""}.`,
    }),
  );
}
