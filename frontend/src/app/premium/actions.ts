"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { CourseOrder } from "@/app/courses/[slug]/order-actions";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function fail(err: unknown, fallback: string): { ok: false; error: string } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (err.status === 401) return { ok: false, error: "Please log in again." };
    if (err.status < 500 && typeof detail === "string") return { ok: false, error: detail };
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
