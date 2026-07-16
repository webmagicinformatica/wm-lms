"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { AdvisorEnquiry, AdvisorEnquiryStatus } from "@/lib/types";

export async function updateAdvisorEnquiryStatusAction(
  enquiryId: string,
  status: AdvisorEnquiryStatus,
): Promise<AdvisorEnquiry> {
  const enquiry = await apiFetch<AdvisorEnquiry>(`/api/admin/advisor-enquiries/${enquiryId}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  revalidatePath("/admin/advisor/enquiries");
  return enquiry;
}
