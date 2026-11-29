"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { CourseOrder } from "@/app/courses/[slug]/order-actions";
import type { MockAttempt } from "@/lib/mock-tests";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function fail(err: unknown, fallback: string): { ok: false; error: string } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (err.status === 401) return { ok: false, error: "Please log in again." };
    if (err.status < 500 && typeof detail === "string") return { ok: false, error: detail };
  }
  return { ok: false, error: fallback };
}

export async function orderPackAction(packId: string): Promise<Result<CourseOrder>> {
  try {
    return { ok: true, data: await apiFetch<CourseOrder>(`/api/mock-tests/${packId}/order`, { method: "POST" }) };
  } catch (err) {
    return fail(err, "Couldn't start checkout. Please try again.");
  }
}

export async function verifyPackOrderAction(
  orderId: string,
  payment: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string },
): Promise<Result<CourseOrder>> {
  try {
    const order = await apiFetch<CourseOrder>(`/api/orders/${orderId}/verify`, {
      method: "POST",
      body: JSON.stringify(payment),
    });
    return { ok: true, data: order };
  } catch (err) {
    return fail(err, "Payment received but couldn't be confirmed. Please contact support.");
  }
}

export async function redeemCreditAction(packId: string): Promise<Result<CourseOrder>> {
  try {
    return { ok: true, data: await apiFetch<CourseOrder>(`/api/mock-tests/${packId}/redeem-credit`, { method: "POST" }) };
  } catch (err) {
    return fail(err, "Couldn't use your credit. Please try again.");
  }
}

export async function startAttemptAction(examId: string): Promise<Result<{ id: string }>> {
  try {
    const attempt = await apiFetch<MockAttempt>(`/api/mock-exams/${examId}/attempts`, { method: "POST" });
    return { ok: true, data: { id: attempt.id } };
  } catch (err) {
    return fail(err, "Couldn't start the exam. Please try again.");
  }
}

export async function saveAnswerAction(
  attemptId: string,
  payload: { question_id: string; selected?: number[]; flagged?: boolean },
): Promise<Result<null>> {
  try {
    await apiFetch(`/api/mock-attempts/${attemptId}/answer`, { method: "PUT", body: JSON.stringify(payload) });
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't save your answer. Check your connection.");
  }
}

export async function submitAttemptAction(attemptId: string, certSlug: string): Promise<Result<null>> {
  try {
    await apiFetch(`/api/mock-attempts/${attemptId}/submit`, { method: "POST" });
    revalidatePath(`/mock-tests/${certSlug}`);
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't submit. Please try again.");
  }
}

export async function updatePackAction(
  packId: string,
  payload: { price?: number; is_published?: boolean },
): Promise<Result<null>> {
  try {
    await apiFetch(`/api/admin/mock-tests/${packId}`, { method: "PATCH", body: JSON.stringify(payload) });
    revalidatePath("/admin/mock-tests");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't save.");
  }
}
