"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Cart, CartCheckoutResponse, CartItem, SubscriptionPlan } from "@/lib/types";

export async function addToCartAction(
  target:
    | { courseId: string }
    | { classroomId: string; classroomBatchId?: string }
    | { plan: SubscriptionPlan },
): Promise<{ error?: string }> {
  const body =
    "courseId" in target
      ? { course_id: target.courseId }
      : "classroomId" in target
        ? { classroom_id: target.classroomId, classroom_batch_id: target.classroomBatchId ?? null }
        : { plan: target.plan };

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

export async function createCartCheckoutAction(kind: "plan" | "orders"): Promise<CartCheckoutResponse> {
  return apiFetch<CartCheckoutResponse>("/api/cart/checkout", {
    method: "POST",
    body: JSON.stringify({ kind }),
  });
}

export async function verifyCartCheckoutAction(
  checkoutId: string,
  ids: { razorpayOrderId: string } | { razorpaySubscriptionId: string },
  razorpayPaymentId: string,
  razorpaySignature: string,
): Promise<CartCheckoutResponse> {
  return apiFetch<CartCheckoutResponse>(`/api/cart/checkout/${checkoutId}/verify`, {
    method: "POST",
    body: JSON.stringify({
      razorpay_order_id: "razorpayOrderId" in ids ? ids.razorpayOrderId : null,
      razorpay_subscription_id: "razorpaySubscriptionId" in ids ? ids.razorpaySubscriptionId : null,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    }),
  });
}
