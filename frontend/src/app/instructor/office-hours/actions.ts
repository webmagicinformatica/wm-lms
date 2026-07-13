"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { InstructorSlot } from "@/lib/types";

const OFFICE_HOURS_PATH = "/instructor/office-hours";

export async function createOfficeHourSlotAction(startsAtIso: string): Promise<InstructorSlot> {
  const slot = await apiFetch<InstructorSlot>("/api/instructor/slots", {
    method: "POST",
    body: JSON.stringify({ starts_at: startsAtIso }),
  });
  revalidatePath(OFFICE_HOURS_PATH);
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
