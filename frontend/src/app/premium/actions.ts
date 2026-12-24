"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { paymentSlowMessage } from "@/lib/payment-errors";
import type { CourseOrder } from "@/app/courses/[slug]/order-actions";

/** `final`: the server refused the request (400, 404 or 409); asking again won't change the answer (PAY-01). */
type Result<T> = { ok: true; data: T } | { ok: false; error: string; final?: boolean };

function fail(err: unknown, fallback: string): { ok: false; error: string; final?: boolean } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (err.status === 401) return { ok: false, error: "Please log in again." };
    const slow = paymentSlowMessage(err.status, err.body);
    if (slow) return { ok: false, error: slow };
    // Only definite refusals are final; other 4xx (429, a proxy's 403 …) may pass on a retry.
    const final = err.status === 400 || err.status === 404 || err.status === 409;
    if (err.status < 500 && typeof detail === "string") return { ok: false, error: detail, final };
    if (final) return { ok: false, error: fallback, final };
  }
  return { ok: false, error: fallback };
}

export async function orderPremiumAction(period: "monthly" | "yearly"): Promise<Result<CourseOrder>> {
  try {
    return {
      ok: true,
      data: await apiFetch<CourseOrder>("/api/premium/order", { method: "POST", body: JSON.stringify({ period }) }),
    };
  } catch (err) {
    return fail(err, "Couldn't start checkout. Please try again.");
  }
}

/** POST /api/premium/autopay: the Razorpay subscription to open Checkout with (P7). */
export type AutopayStart = {
  subscription_id: string;
  key_id: string;
  amount: string;
  currency: string;
  name: string;
};

export async function startPremiumAutopayAction(): Promise<Result<AutopayStart>> {
  try {
    return { ok: true, data: await apiFetch<AutopayStart>("/api/premium/autopay", { method: "POST" }) };
  } catch (err) {
    return fail(err, "Couldn't start auto-pay. Please try again, or buy a pass instead.");
  }
}

export async function verifyPremiumAutopayAction(payment: {
  razorpay_subscription_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<Result<null>> {
  try {
    await apiFetch("/api/premium/autopay/verify", { method: "POST", body: JSON.stringify(payment) });
    revalidatePath("/premium");
    revalidatePath("/student/profile");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Payment received but couldn't be confirmed yet. It will show here within a few minutes.");
  }
}

export async function verifyPremiumOrderAction(
  orderId: string,
  payment: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string },
): Promise<Result<CourseOrder>> {
  try {
    const order = await apiFetch<CourseOrder>(`/api/orders/${orderId}/verify`, {
      method: "POST",
      body: JSON.stringify(payment),
    });
    revalidatePath("/premium");
    return { ok: true, data: order };
  } catch (err) {
    return fail(err, "Payment received but couldn't be confirmed. Please contact support.");
  }
}
