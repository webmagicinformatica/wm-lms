"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createCourseOrderAction, verifyCourseOrderAction } from "@/app/courses/[slug]/order-actions";
import {
  CONFIRMING_LATER_MESSAGE,
  SITE_UPDATED_MESSAGE,
  confirmPayment,
  isStaleAction,
  reloadSoon,
} from "@/lib/checkout-resilience";
import { enablePushFromGesture } from "@/lib/push-client";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const SLOW_MS = 30_000;

export function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay checkout script"));
    document.body.appendChild(script);
  });
}

/** Rejects if `promise` takes longer than `ms`, so the button never spins forever. */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

type Phase = "idle" | "working" | "payment" | "confirming" | "done";

const LABEL: Record<Phase, string> = {
  idle: "",
  working: "Enrolling…",
  payment: "Complete payment in the window…",
  confirming: "Payment received, confirming…",
  done: "Enrolled! Opening your courses…",
};

/**
 * Enroll / Buy button on a course page. Orders just this course (see
 * createCourseOrderAction), then either goes straight to My Courses (free)
 * or opens Razorpay (paid). Every exit path -- success, error, timeout,
 * payment window closed -- leaves the button in a clear state.
 */
export function BuyCourseButton({
  courseId,
  courseTitle,
  isFree,
}: {
  courseId: string;
  courseTitle: string;
  isFree: boolean;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);

  function finishEnrolled() {
    setPhase("done");
    router.push("/student/my-courses");
    router.refresh();
  }

  function fail(message: string) {
    setError(message);
    setPhase("idle");
  }

  async function handleClick() {
    // Free enrollments also turn on notifications (study reminders, new
    // courses). Asked here, synchronously in the click, because browsers
    // only show the permission prompt during a user gesture.
    if (isFree) void enablePushFromGesture();
    setPhase("working");
    setError(null);
    try {
      const result = await withTimeout(createCourseOrderAction(courseId), SLOW_MS);
      if (!result.ok) {
        if (result.alreadyEnrolled) return finishEnrolled();
        return fail(result.error);
      }
      const order = result.data;
      if (order.status === "free" || order.status === "paid") return finishEnrolled();

      if (!order.razorpay_order_id || !order.razorpay_key_id) {
        return fail("Online payment isn't available right now. Please try again later.");
      }
      await withTimeout(loadRazorpayScript(), SLOW_MS);

      setPhase("payment");
      const razorpay = new window.Razorpay({
        key: order.razorpay_key_id,
        amount: Math.round(Number(order.amount) * 100),
        currency: order.currency,
        name: "WebMagic Informatica",
        description: courseTitle,
        order_id: order.razorpay_order_id,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setPhase("working");
          // Retried through a restart; if it never gets through, the backend
          // settles the captured payment on its own (PAY-01).
          const confirmed = await confirmPayment(() => verifyCourseOrderAction(order.order_id, response));
          if (confirmed.status === "paid") return finishEnrolled();
          if (confirmed.status === "refused") return fail(confirmed.error);
          // Paid but not confirmed yet: keep the button disabled so nobody pays twice.
          setError(CONFIRMING_LATER_MESSAGE);
          setPhase("confirming");
        },
        modal: { ondismiss: () => setPhase("idle") },
      });
      razorpay.open();
    } catch (err) {
      if (isStaleAction(err)) {
        fail(SITE_UPDATED_MESSAGE);
        return reloadSoon();
      }
      fail(
        err instanceof Error && err.message === "timeout"
          ? "This is taking longer than usual. Please check your connection and try again."
          : "Something went wrong starting checkout. Please try again.",
      );
    }
  }

  const busy = phase !== "idle";
  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleClick}
        disabled={busy}
        aria-busy={busy}
        className="w-full rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-70"
      >
        {busy ? LABEL[phase] : isFree ? "Enroll for free" : "Buy course"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
