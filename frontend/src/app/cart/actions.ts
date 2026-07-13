"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Cart, CartCheckoutResponse, CartItem } from "@/lib/types";

export async function addToCartAction(
  target: { courseId: string } | { classroomId: string; classroomBatchId?: string },
): Promise<{ error?: string }> {
  const body =
    "courseId" in target
      ? { course_id: target.courseId }
      : { classroom_id: target.classroomId, classroom_batch_id: target.classroomBatchId ?? null };

  try {
    await apiFetch<CartItem>("/api/cart/items", { method: "POST", body: JSON.stringify(body) });
  } catch (err) {
    if (err instanceof ApiError) {
      const detail = (err.body as { detail?: unknown } | null)?.detail;
      if (typeof detail === "string") return { error: detail };
    }
    return { error: "Could not add this to your cart. Please try again." };
  }

  revalidatePath("/cart");
  return {};
}

export async function removeFromCartAction(itemId: string): Promise<void> {
  await apiFetch<void>(`/api/cart/items/${itemId}`, { method: "DELETE" });
  revalidatePath("/cart");
}

export async function getCartAction(): Promise<Cart> {
  return apiFetch<Cart>("/api/cart");
}

export async function createCartCheckoutAction(): Promise<CartCheckoutResponse> {
  return apiFetch<CartCheckoutResponse>("/api/cart/checkout", { method: "POST" });
}

export async function verifyCartCheckoutAction(
  checkoutId: string,
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
): Promise<CartCheckoutResponse> {
  return apiFetch<CartCheckoutResponse>(`/api/cart/checkout/${checkoutId}/verify`, {
    method: "POST",
    body: JSON.stringify({
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    }),
  });
}
