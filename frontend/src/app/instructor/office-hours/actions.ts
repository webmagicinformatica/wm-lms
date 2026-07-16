"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { InstructorAvailabilityRule, InstructorCalendarCc, InstructorSlot } from "@/lib/types";

const OFFICE_HOURS_PATH = "/instructor/office-hours";

/** instructorId is admin-only: when set, the slot is created for that
 * instructor instead of the caller (see admin/office-hours, which passes
 * it through so an admin can manage any instructor's office hours). */
export async function createOfficeHourSlotAction(
  startsAtIso: string,
  durationMinutes: number,
  instructorId?: string,
): Promise<InstructorSlot> {
  const slot = await apiFetch<InstructorSlot>("/api/instructor/slots", {
    method: "POST",
    body: JSON.stringify({
      starts_at: startsAtIso,
      duration_minutes: durationMinutes,
      ...(instructorId ? { instructor_id: instructorId } : {}),
    }),
  });
  revalidatePath(OFFICE_HOURS_PATH);
  if (instructorId) revalidatePath("/admin/office-hours");
  return slot;
}

export async function deleteOfficeHourSlotAction(slotId: string) {
  try {
    await apiFetch<void>(`/api/instructor/slots/${slotId}`, { method: "DELETE" });
  } catch (err) {
    let message = "Couldn't delete that slot. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${OFFICE_HOURS_PATH}?error=${encodeURIComponent(message)}`);
  }
  redirect(OFFICE_HOURS_PATH);
}

/** instructorId is admin-only, same override semantics as
 * createOfficeHourSlotAction. Doesn't redirect (like the slot version) so
 * it's safe to call from both instructor and admin contexts. */
export async function createAvailabilityRuleAction(
  dayOfWeek: number,
  startTime: string,
  endTime: string,
  slotDurationMinutes: number,
  instructorId?: string,
): Promise<InstructorAvailabilityRule> {
  const rule = await apiFetch<InstructorAvailabilityRule>("/api/instructor/availability-rules", {
    method: "POST",
    body: JSON.stringify({
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      slot_duration_minutes: slotDurationMinutes,
      ...(instructorId ? { instructor_id: instructorId } : {}),
    }),
  });
  revalidatePath(OFFICE_HOURS_PATH);
  if (instructorId) revalidatePath("/admin/office-hours");
  return rule;
}

export async function toggleAvailabilityRuleAction(
  ruleId: string,
  isActive: boolean,
): Promise<InstructorAvailabilityRule> {
  const rule = await apiFetch<InstructorAvailabilityRule>(`/api/instructor/availability-rules/${ruleId}`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: isActive }),
  });
  revalidatePath(OFFICE_HOURS_PATH);
  revalidatePath("/admin/office-hours");
  return rule;
}

export async function deleteAvailabilityRuleAction(ruleId: string) {
  try {
    await apiFetch<void>(`/api/instructor/availability-rules/${ruleId}`, { method: "DELETE" });
  } catch (err) {
    let message = "Couldn't delete that rule. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${OFFICE_HOURS_PATH}?error=${encodeURIComponent(message)}`);
  }
  redirect(OFFICE_HOURS_PATH);
}

/** instructorId is admin-only, same override semantics as
 * createOfficeHourSlotAction. Doesn't redirect so it's safe to call from
 * both instructor and admin contexts. */
export async function updateCalendarCcAction(
  calendarCcEmail: string,
  instructorId?: string,
): Promise<InstructorCalendarCc> {
  const result = await apiFetch<InstructorCalendarCc>("/api/instructor/calendar-cc", {
    method: "PATCH",
    body: JSON.stringify({
      calendar_cc_email: calendarCcEmail || null,
      ...(instructorId ? { instructor_id: instructorId } : {}),
    }),
  });
  revalidatePath(OFFICE_HOURS_PATH);
  if (instructorId) revalidatePath("/admin/office-hours");
  return result;
}
