"use server";

import { apiFetch, ApiError } from "@/lib/api-client";
import { AdvisorEnquiry } from "@/lib/types";

export type BookAdvisorSlotInput = {
  name: string;
  email: string;
  phone: string;
  message: string;
};

export type BookAdvisorSlotResult =
  | { success: true; enquiry: AdvisorEnquiry }
  | { success: false; error: string };

/** Deliberately does not require login: anyone reaching the marketing site
 * can book a callback, mirroring app/contact/actions.ts. */
export async function bookAdvisorSlotAction(
  slotId: string,
  input: BookAdvisorSlotInput,
): Promise<BookAdvisorSlotResult> {
  try {
    const enquiry = await apiFetch<AdvisorEnquiry>(`/api/public/advisor-slots/${slotId}/book`, {
      method: "POST",
      body: JSON.stringify({
        name: input.name,
        email: input.email,
        phone: input.phone,
        message: input.message || null,
      }),
    });
    return { success: true, enquiry };
  } catch (err) {
    let message = "That slot was just taken -- pick another.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    return { success: false, error: message };
  }
}
