"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { AdvisorAvailabilityRule, AdvisorSlot } from "@/lib/types";

const ADVISOR_SLOTS_PATH = "/admin/advisor/slots";

export async function createAdvisorSlotAction(
  startsAtIso: string,
  durationMinutes: number,
  advisorName: string,
): Promise<AdvisorSlot> {
  const slot = await apiFetch<AdvisorSlot>("/api/admin/advisor-slots", {
    method: "POST",
    body: JSON.stringify({
      starts_at: startsAtIso,
      duration_minutes: durationMinutes,
      advisor_name: advisorName || null,
    }),
  });
  revalidatePath(ADVISOR_SLOTS_PATH);
  return slot;
}

export async function deleteAdvisorSlotAction(slotId: string) {
  try {
    await apiFetch<void>(`/api/admin/advisor-slots/${slotId}`, { method: "DELETE" });
  } catch (err) {
    let message = "Couldn't delete that slot. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${ADVISOR_SLOTS_PATH}?error=${encodeURIComponent(message)}`);
  }
  revalidatePath(ADVISOR_SLOTS_PATH);
  redirect(ADVISOR_SLOTS_PATH);
}

/** Safe by default -- skips booked slots, mirroring the single-slot delete's
 * own protection, so one click here can never wipe out a real advisor
 * booking. */
export async function deleteAllAdvisorSlotsAction(): Promise<void> {
  await apiFetch<void>("/api/admin/advisor-slots", { method: "DELETE" });
  revalidatePath(ADVISOR_SLOTS_PATH);
}

export async function createAdvisorAvailabilityRuleAction(
  dayOfWeek: number,
  startTime: string,
  endTime: string,
  slotDurationMinutes: number,
  advisorName: string,
): Promise<AdvisorAvailabilityRule> {
  const rule = await apiFetch<AdvisorAvailabilityRule>("/api/admin/advisor-availability-rules", {
    method: "POST",
    body: JSON.stringify({
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      slot_duration_minutes: slotDurationMinutes,
      advisor_name: advisorName || null,
    }),
  });
  revalidatePath(ADVISOR_SLOTS_PATH);
  return rule;
}

export async function toggleAdvisorAvailabilityRuleAction(
  ruleId: string,
  isActive: boolean,
): Promise<AdvisorAvailabilityRule> {
  const rule = await apiFetch<AdvisorAvailabilityRule>(`/api/admin/advisor-availability-rules/${ruleId}`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: isActive }),
  });
  revalidatePath(ADVISOR_SLOTS_PATH);
  return rule;
}

export async function deleteAdvisorAvailabilityRuleAction(ruleId: string) {
  try {
    await apiFetch<void>(`/api/admin/advisor-availability-rules/${ruleId}`, { method: "DELETE" });
  } catch (err) {
    let message = "Couldn't delete that rule. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${ADVISOR_SLOTS_PATH}?error=${encodeURIComponent(message)}`);
  }
  revalidatePath(ADVISOR_SLOTS_PATH);
  redirect(ADVISOR_SLOTS_PATH);
}
