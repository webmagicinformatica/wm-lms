"use server";

import { apiFetch, ApiError } from "@/lib/api-client";
import { OrderCreateResponse } from "@/lib/types";

export type LeadSubmitState = {
  success: boolean;
  error: string | null;
};

/** Deliberately does not require login: the brochure/content download gate
 * is reachable by anonymous visitors on the marketing site. */
export async function submitLeadAction(
  leadFormId: string,
  classroomId: string,
  fieldKeys: string[],
  _prevState: LeadSubmitState,
  formData: FormData,
): Promise<LeadSubmitState> {
  const data: Record<string, string> = {};
  for (const key of fieldKeys) {
    data[key] = String(formData.get(key) ?? "").trim();
  }

  try {
    await apiFetch("/api/public/lead-submissions", {
      method: "POST",
      body: JSON.stringify({ lead_form_id: leadFormId, classroom_id: classroomId, data }),
    });
  } catch (err) {
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") return { success: false, error: body.detail };
    }
    return { success: false, error: "Something went wrong. Please try again." };
  }

  return { success: true, error: null };
}

export async function createClassroomOrderAction(
  classroomId: string,
  classroomBatchId?: string,
): Promise<OrderCreateResponse> {
  return apiFetch<OrderCreateResponse>("/api/orders", {
    method: "POST",
    body: JSON.stringify({ classroom_id: classroomId, classroom_batch_id: classroomBatchId ?? null }),
  });
}

export async function verifyClassroomOrderAction(
  orderId: string,
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
): Promise<OrderCreateResponse> {
  return apiFetch<OrderCreateResponse>(`/api/orders/${orderId}/verify`, {
    method: "POST",
    body: JSON.stringify({
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    }),
  });
}
