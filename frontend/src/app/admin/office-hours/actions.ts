"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";

const ADMIN_OFFICE_HOURS_PATH = "/admin/office-hours";

export async function deleteAdminOfficeHourSlotAction(slotId: string, instructorId: string) {
  const redirectTo = `${ADMIN_OFFICE_HOURS_PATH}?instructor_id=${instructorId}`;
  try {
    await apiFetch<void>(`/api/instructor/slots/${slotId}`, { method: "DELETE" });
  } catch (err) {
    let message = "Couldn't delete that slot. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${redirectTo}&error=${encodeURIComponent(message)}`);
  }
  revalidatePath(ADMIN_OFFICE_HOURS_PATH);
  redirect(redirectTo);
}

/** instructorId comes first (not ruleId) so admin/office-hours/page.tsx can
 * do `.bind(null, instructorId)` and hand the resulting (ruleId) => ...
 * function down to AvailabilityRulesManager as a normal prop -- Next
 * supports binding a Server Action's remaining args after it's already
 * crossed the server/client boundary once. */
/** Safe by default -- skips booked slots, mirroring the single-slot delete's
 * own protection, so one click here can never wipe out a real student
 * booking. */
export async function deleteAllAdminOfficeHourSlotsAction(instructorId: string): Promise<void> {
  await apiFetch<void>(`/api/instructor/slots?instructor_id=${instructorId}`, {
    method: "DELETE",
  });
  revalidatePath(ADMIN_OFFICE_HOURS_PATH);
}

export async function deleteAdminAvailabilityRuleAction(instructorId: string, ruleId: string) {
  const redirectTo = `${ADMIN_OFFICE_HOURS_PATH}?instructor_id=${instructorId}`;
  try {
    await apiFetch<void>(`/api/instructor/availability-rules/${ruleId}`, { method: "DELETE" });
  } catch (err) {
    let message = "Couldn't delete that rule. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${redirectTo}&error=${encodeURIComponent(message)}`);
  }
  revalidatePath(ADMIN_OFFICE_HOURS_PATH);
  redirect(redirectTo);
}
