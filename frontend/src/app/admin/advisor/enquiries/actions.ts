"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import { AdvisorEnquiry, AdvisorEnquiryStatus } from "@/lib/types";

export async function updateAdvisorEnquiryStatusAction(
  enquiryId: string,
  status: AdvisorEnquiryStatus,
): Promise<ActionResult<AdvisorEnquiry>> {
  try {
    const enquiry = await apiFetch<AdvisorEnquiry>(`/api/admin/advisor-enquiries/${enquiryId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    revalidatePath("/admin/advisor/enquiries");
    return { ok: true, data: enquiry };
  } catch (err) {
    return handleActionError(err);
  }
}
