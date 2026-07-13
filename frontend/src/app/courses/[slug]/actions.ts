"use server";

import { apiFetch } from "@/lib/api-client";
import { OrderCreateResponse } from "@/lib/types";

export async function createOrderAction(courseId: string): Promise<OrderCreateResponse> {
  return apiFetch<OrderCreateResponse>("/api/orders", {
    method: "POST",
    body: JSON.stringify({ course_id: courseId }),
  });
}

export async function verifyOrderAction(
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
