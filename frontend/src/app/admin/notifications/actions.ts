"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";

const PATH = "/admin/notifications";

type LogEntry = { push_sent: number; push_failed: number; emails_queued: number; body: string };

function errorMessage(err: unknown) {
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") return body.detail;
    if (body && Array.isArray(body.detail)) return "Please check the fields and try again.";
  }
  return "Something went wrong. Please try again.";
}

function done(message: string, kind: "success" | "error" = "success"): never {
  revalidatePath(PATH);
  redirect(`${PATH}?${kind}=${encodeURIComponent(message)}`);
}

export async function saveNotificationSettingsAction(formData: FormData) {
  try {
    await apiFetch("/api/admin/notifications", {
      method: "PUT",
      body: JSON.stringify({
        new_course_enabled: formData.get("new_course_enabled") === "on",
        new_course_title: String(formData.get("new_course_title") ?? ""),
        new_course_body: String(formData.get("new_course_body") ?? ""),
        inactivity_enabled: formData.get("inactivity_enabled") === "on",
        inactivity_days: Number(formData.get("inactivity_days") ?? 7),
        inactivity_max_reminders: Number(formData.get("inactivity_max_reminders") ?? 3),
        inactivity_email_fallback: formData.get("inactivity_email_fallback") === "on",
        inactivity_title: String(formData.get("inactivity_title") ?? ""),
        inactivity_body: String(formData.get("inactivity_body") ?? ""),
        daily_report_enabled: formData.get("daily_report_enabled") === "on",
      }),
    });
  } catch (err) {
    done(errorMessage(err), "error");
  }
  done("Notification settings saved.");
}

export async function sendTestNotificationAction() {
  let result: LogEntry | null = null;
  try {
    result = await apiFetch<LogEntry>("/api/admin/notifications/test", { method: "POST" });
  } catch (err) {
    done(errorMessage(err), "error");
  }
  done(
    result && result.push_sent > 0
      ? `Test sent to ${result.push_sent} of your device${result.push_sent === 1 ? "" : "s"}. It should appear in a few seconds.`
      : "The test couldn't be delivered. Try turning notifications off and on again in this browser.",
    result && result.push_sent > 0 ? "success" : "error",
  );
}

export async function sendBroadcastAction(formData: FormData) {
  let result: LogEntry | null = null;
  try {
    result = await apiFetch<LogEntry>("/api/admin/notifications/broadcast", {
      method: "POST",
      body: JSON.stringify({
        title: String(formData.get("title") ?? ""),
        body: String(formData.get("body") ?? ""),
        url: String(formData.get("url") ?? "/"),
      }),
    });
  } catch (err) {
    done(errorMessage(err), "error");
  }
  done(`Announcement sent to ${result?.push_sent ?? 0} device(s)${result?.push_failed ? ` (${result.push_failed} could not be reached)` : ""}.`);
}

export async function runRemindersNowAction() {
  let result: LogEntry | null = null;
  try {
    result = await apiFetch<LogEntry | null>("/api/admin/notifications/run-reminders", { method: "POST" });
  } catch (err) {
    done(errorMessage(err), "error");
  }
  done(result ? `Reminders run: ${result.body}` : "Reminders run: nobody needed a reminder right now.");
}

export async function removeSubscriberAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  try {
    await apiFetch(`/api/admin/notifications/subscribers/${encodeURIComponent(id)}`, { method: "DELETE" });
  } catch (err) {
    done(errorMessage(err), "error");
  }
  done("Device removed. It won't get notifications unless it turns them on again.");
}

export async function sendDailyReportNowAction() {
  let sentTo = "";
  try {
    const result = await apiFetch<{ sent_to: string }>("/api/admin/reports/daily/send", { method: "POST" });
    sentTo = result.sent_to;
  } catch (err) {
    done(errorMessage(err), "error");
  }
  done(`Report sent to ${sentTo}. It should arrive in a minute.`);
}
