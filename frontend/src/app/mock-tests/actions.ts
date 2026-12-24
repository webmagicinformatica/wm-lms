"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { paymentSlowMessage } from "@/lib/payment-errors";
import type { CourseOrder } from "@/app/courses/[slug]/order-actions";
import type { MockAttempt, MockReadinessAttempt, MockStudyPlan } from "@/lib/mock-tests";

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

// ---------- free readiness check ----------

export async function startReadinessAction(packId: string): Promise<Result<{ id: string }>> {
  try {
    const attempt = await apiFetch<MockReadinessAttempt>(`/api/mock-tests/${packId}/readiness`, { method: "POST" });
    return { ok: true, data: { id: attempt.id } };
  } catch (err) {
    return fail(err, "Couldn't start the readiness check. Please try again.");
  }
}

export async function saveReadinessAnswerAction(
  attemptId: string,
  payload: { question_id: string; selected?: number[]; flagged?: boolean },
): Promise<Result<null>> {
  // Flags only live on the screen for the short check.
  if (payload.selected === undefined) return { ok: true, data: null };
  try {
    await apiFetch(`/api/mock-readiness/${attemptId}/answer`, {
      method: "PUT",
      body: JSON.stringify({ question_id: payload.question_id, selected: payload.selected }),
    });
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't save your answer. Check your connection.");
  }
}

export async function submitReadinessAction(attemptId: string, certSlug: string): Promise<Result<null>> {
  try {
    await apiFetch(`/api/mock-readiness/${attemptId}/submit`, { method: "POST" });
    revalidatePath(`/mock-tests/${certSlug}`);
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't submit. Please try again.");
  }
}

// ---------- Premium: AI tutor and study plan ----------

export async function askTutorAction(
  attemptId: string,
  questionId: string,
): Promise<Result<{ answer: string; remaining_today: number }>> {
  try {
    const data = await apiFetch<{ answer: string; remaining_today: number }>(`/api/mock-attempts/${attemptId}/tutor`, {
      method: "POST",
      body: JSON.stringify({ question_id: questionId }),
    });
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiError && err.status === 503) {
      const detail = (err.body as { detail?: unknown } | null)?.detail;
      return { ok: false, error: typeof detail === "string" ? detail : "The AI tutor isn't available right now." };
    }
    return fail(err, "The AI tutor couldn't answer just now. Please try again.");
  }
}

export async function studyPlanAction(attemptId: string): Promise<Result<MockStudyPlan>> {
  try {
    return { ok: true, data: await apiFetch<MockStudyPlan>(`/api/mock-attempts/${attemptId}/study-plan`) };
  } catch (err) {
    return fail(err, "Couldn't build your study plan. Refresh to try again.");
  }
}

export async function updatePackAction(
  packId: string,
  payload: { price?: number; is_published?: boolean; sold_separately?: boolean },
): Promise<Result<null>> {
  try {
    await apiFetch(`/api/admin/mock-tests/${packId}`, { method: "PATCH", body: JSON.stringify(payload) });
    revalidatePath("/admin/mock-tests");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't save.");
  }
}
