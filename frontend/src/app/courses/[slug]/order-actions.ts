"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { paymentSlowMessage } from "@/lib/payment-errors";

/** Response of POST /api/orders (backend OrderCreateResponse). */
export type CourseOrder = {
  status: "free" | "pending" | "paid";
  order_id: string;
  amount: string;
  currency: string;
  razorpay_order_id: string | null;
  razorpay_key_id: string | null;
};

/** `final`: the server refused the request (400, 404 or 409); asking again won't change the answer (PAY-01). */
type Result<T> = { ok: true; data: T } | { ok: false; error: string; alreadyEnrolled?: boolean; final?: boolean };

function errorResult(err: unknown, fallback: string): { ok: false; error: string; alreadyEnrolled?: boolean; final?: boolean } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (err.status === 409 && detail === "Already enrolled") {
      return { ok: false, error: "You're already enrolled.", alreadyEnrolled: true };
    }
    if (err.status === 401) return { ok: false, error: "Please log in again to enroll." };
    const slow = paymentSlowMessage(err.status, err.body);
    if (slow) return { ok: false, error: slow };
    // 4xx details are written for users ("Course not found"); 5xx ones aren't.
    // Only definite refusals are final; other 4xx (429, a proxy's 403 …) may pass on a retry.
    const final = err.status === 400 || err.status === 404 || err.status === 409;
    if (err.status < 500 && typeof detail === "string") return { ok: false, error: detail, final };
    if (final) return { ok: false, error: fallback, final };
  }
  return { ok: false, error: fallback };
}

/**
 * Orders exactly one course (POST /api/orders), independent of the cart, so a
 * course page's Enroll/Buy button never checks out other cart items and a
 * failed attempt can't leave the course stuck "Already in cart". Free
 * courses (and every course in "All courses free" mode) enroll immediately.
 * Errors come back as values: thrown server-action errors are redacted in
 * production and would leave the button with nothing to show.
 */
export async function createCourseOrderAction(courseId: string): Promise<Result<CourseOrder>> {
  try {
    const order = await apiFetch<CourseOrder>("/api/orders", {
      method: "POST",
      body: JSON.stringify({ course_id: courseId }),
    });
    if (order.status === "free") revalidatePath("/student/my-courses");
    return { ok: true, data: order };
  } catch (err) {
    return errorResult(err, "Couldn't start enrollment. Please try again.");
  }
}

export async function verifyCourseOrderAction(
  orderId: string,
  payment: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string },
): Promise<Result<CourseOrder>> {
  try {
    const order = await apiFetch<CourseOrder>(`/api/orders/${orderId}/verify`, {
      method: "POST",
      body: JSON.stringify(payment),
    });
    revalidatePath("/student/my-courses");
    return { ok: true, data: order };
  } catch (err) {
    return errorResult(err, "Payment received but couldn't be confirmed. Please contact support.");
  }
}
