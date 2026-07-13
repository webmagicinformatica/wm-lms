"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Event, EventType } from "@/lib/types";
import { parseTagNames } from "@/lib/tags";

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

export async function bulkSetEventVisibilityAction(ids: string[], isPublic: boolean) {
  const result = await settleEach(ids, (id) =>
    apiFetch<Event>(`/api/events/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_public: isPublic }),
    }),
  );
  revalidatePath("/admin/events");
  return result;
}

export async function bulkDeleteEventsAction(ids: string[]) {
  const result = await settleEach(ids, (id) => apiFetch<void>(`/api/events/${id}`, { method: "DELETE" }));
  revalidatePath("/admin/events");
  return result;
}

function editPath(id: string) {
  return `/admin/events/${id}/edit`;
}

function handleActionError(id: string | null, err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  const target = id ? editPath(id) : "/admin/events/new";
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

function buildEventPayload(formData: FormData) {
  const courseId = String(formData.get("course_id") ?? "");
  const classroomId = String(formData.get("classroom_id") ?? "");
  const categoryId = String(formData.get("category_id") ?? "");
  const endsAt = String(formData.get("ends_at") ?? "");
  const meetingUrl = String(formData.get("meeting_url") ?? "");

  return {
    type: String(formData.get("type") ?? "DEMO_LECTURE") as EventType,
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "") || null,
    course_id: courseId || null,
    classroom_id: classroomId || null,
    category_id: categoryId || null,
    tag_names: parseTagNames(String(formData.get("tags") ?? "")),
    tool_names: parseTagNames(String(formData.get("tools") ?? "")),
    cert_names: parseTagNames(String(formData.get("certs") ?? "")),
    starts_at: new Date(String(formData.get("starts_at"))).toISOString(),
    ends_at: endsAt ? new Date(endsAt).toISOString() : null,
    meeting_url: meetingUrl || null,
    is_public: formData.get("is_public") === "on",
  };
}

export async function createEventAction(formData: FormData) {
  const payload = buildEventPayload(formData);
  if (!payload.title || !formData.get("starts_at")) return;

  let event: Event;
  try {
    event = await apiFetch<Event>("/api/events", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(null, err);
  }

  redirect(editPath(event.id));
}

export async function updateEventAction(id: string, formData: FormData) {
  const payload = buildEventPayload(formData);

  try {
    await apiFetch<Event>(`/api/events/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }

  redirect(editPath(id));
}

export async function deleteEventAction(id: string) {
  try {
    await apiFetch<void>(`/api/events/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect("/admin/events");
}
