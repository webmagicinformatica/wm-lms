"use server";

import { revalidatePath } from "next/cache";

import type { CourseOrder } from "@/app/courses/[slug]/order-actions";
import { ApiError, apiFetch } from "@/lib/api-client";
import { paymentSlowMessage } from "@/lib/payment-errors";

type Result =
  | { ok: true; data: CourseOrder }
  | { ok: false; error: string; reason?: "owned" | "price_changed" };

/**
 * Starts buying a whole career path (CP-02). `expectedAmount` is the amount
 * the button showed; the server works out the price itself and refuses if the
 * two differ, so nobody pays an amount they didn't see. Payment is confirmed
 * with verifyCourseOrderAction, like any other order.
 */
export async function createPathOrderAction(pathId: string, expectedAmount: string): Promise<Result> {
  try {
    const order = await apiFetch<CourseOrder>(`/api/learning-paths/${pathId}/order`, {
      method: "POST",
      body: JSON.stringify({ expected_amount: expectedAmount }),
    });
    if (order.status === "free") revalidatePath("/student/my-courses");
    return { ok: true, data: order };
  } catch (err) {
    if (err instanceof ApiError) {
      const detail = (err.body as { detail?: unknown } | null)?.detail;
      if (err.status === 409 && detail === "Already owned")
        return { ok: false, reason: "owned", error: "These courses are already yours." };
      if (err.status === 409 && detail === "Price changed")
        return { ok: false, reason: "price_changed", error: "The price has just changed. Please check it and try again." };
      if (err.status === 401) return { ok: false, error: "Please log in again to buy this path." };
      const slow = paymentSlowMessage(err.status, err.body);
      if (slow) return { ok: false, error: slow };
      if (err.status < 500 && typeof detail === "string") return { ok: false, error: detail };
    }
    return { ok: false, error: "Couldn't start checkout. Please try again." };
  }
}
