"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { verifyCourseOrderAction } from "@/app/courses/[slug]/order-actions";
import { createPathOrderAction } from "@/app/learning-paths/[slug]/order-actions";
import { loadRazorpayScript, withTimeout } from "@/components/checkout/buy-course-button";
import {
  CONFIRMING_LATER_MESSAGE,
  SITE_UPDATED_MESSAGE,
  confirmPayment,
  isStaleAction,
  reloadSoon,
} from "@/lib/checkout-resilience";

const SLOW_MS = 30_000;

type Phase = "idle" | "working" | "payment" | "confirming" | "done";

const LABEL: Record<Exclude<Phase, "idle">, string> = {
  working: "One moment…",
  payment: "Complete payment in the window…",
  confirming: "Payment received, confirming…",
  done: "Done! Opening your courses…",
};

/**
 * Buys a whole career path (or adds its remaining courses when there is
 * nothing left to pay). Same checkout steps as BuyCourseButton: every exit
 * leaves the button in a clear state, and a payment that can't be confirmed
 * yet keeps it disabled so nobody pays twice.
 */
export function BuyPathButton({
  pathId,
  pathTitle,
  payable,
  label,
  className,
}: {
  pathId: string;
  pathTitle: string;
  /** The amount shown on the page; checkout refuses if the server disagrees. */
  payable: string;
  label: string;
  className: string;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);

  function finish() {
    setPhase("done");
    router.push("/student/my-courses");
    router.refresh();
  }

  function fail(message: string) {
    setError(message);
    setPhase("idle");
  }

  async function handleClick() {
    setPhase("working");
    setError(null);
    try {
      const result = await withTimeout(createPathOrderAction(pathId, payable), SLOW_MS);
      if (!result.ok) {
        if (result.reason === "owned") return finish();
        if (result.reason === "price_changed") router.refresh();
        return fail(result.error);
      }
      const order = result.data;
      if (order.status !== "pending") return finish();
      if (!order.razorpay_order_id || !order.razorpay_key_id) {
        return fail("Online payment isn't available right now. Please try again later.");
      }
      await withTimeout(loadRazorpayScript(), SLOW_MS);

      setPhase("payment");
      new window.Razorpay({
        key: order.razorpay_key_id,
        amount: Math.round(Number(order.amount) * 100),
        currency: order.currency,
        name: "WebMagic Informatica",
        description: `${pathTitle} career path`,
        order_id: order.razorpay_order_id,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setPhase("confirming");
          const confirmed = await confirmPayment(() => verifyCourseOrderAction(order.order_id, response));
          if (confirmed.status === "paid") return finish();
          if (confirmed.status === "refused") return fail(confirmed.error);
          setError(CONFIRMING_LATER_MESSAGE);
        },
        modal: { ondismiss: () => setPhase("idle") },
      }).open();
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
      <button type="button" onClick={handleClick} disabled={busy} aria-busy={busy} className={`${className} disabled:opacity-70`}>
        {phase === "idle" ? label : LABEL[phase]}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
