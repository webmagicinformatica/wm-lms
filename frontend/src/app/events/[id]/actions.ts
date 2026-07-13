"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { EventRegistration } from "@/lib/types";

export type RegisterFormState = {
  success: boolean;
  error: string | null;
};

/**
 * Deliberately does not require login: registration only optionally
 * attaches the caller's identity (apiFetch forwards the access_token
 * cookie if present), it never redirects an anonymous visitor away.
 */
export async function registerForEventAction(
  eventId: string,
  _prevState: RegisterFormState,
  formData: FormData,
): Promise<RegisterFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (!name || !email || !phone) {
    return { success: false, error: "Name, email, and phone are required." };
  }

  try {
    await apiFetch<EventRegistration>(`/api/events/${eventId}/register`, {
      method: "POST",
      body: JSON.stringify({ name, email, phone }),
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      return { success: false, error: "You're already registered for this event." };
    }
    return { success: false, error: "Something went wrong. Please try again." };
  }

  revalidatePath(`/events/${eventId}`);
  return { success: true, error: null };
}
