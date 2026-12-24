"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { loadRazorpayScript, withTimeout } from "@/components/checkout/buy-course-button";
import { orderPackAction, verifyPackOrderAction } from "@/app/mock-tests/actions";
import {
  CONFIRMING_LATER_MESSAGE,
  SITE_UPDATED_MESSAGE,
  confirmPayment,
  isStaleAction,
  reloadSoon,
} from "@/lib/checkout-resilience";

const SLOW_MS = 30_000;

/** Buys a mock-test pack: Razorpay checkout, then the page refreshes with
 * the exams unlocked. Every exit path leaves the button in a clear state. */
export function BuyPackButton({
  packId,
  label,
  description,
  variant = "primary",
}: {
  packId: string;
  label: string;
  description: string;
  /** "secondary": an outline button under the Premium prompt (MT-02). */
  variant?: "primary" | "secondary";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function done() {
    setBusy("Unlocked! Loading your exams…");
    router.refresh();
  }
  function fail(message: string) {
    setError(message);
    setBusy(null);
  }

  async function handleClick() {
    setBusy("Starting checkout…");
    setError(null);
    try {
      const result = await withTimeout(orderPackAction(packId), SLOW_MS);
      if (!result.ok) return fail(result.error);
      const order = result.data;
      if (order.status === "free" || order.status === "paid") return done();
      if (!order.razorpay_order_id || !order.razorpay_key_id) {
        return fail("Online payment isn't available right now. Please try again later.");
      }
      await withTimeout(loadRazorpayScript(), SLOW_MS);
      setBusy("Complete payment in the window…");
      new window.Razorpay({
        key: order.razorpay_key_id,
        amount: Math.round(Number(order.amount) * 100),
        currency: order.currency,
        name: "WebMagic Informatica",
        description,
        order_id: order.razorpay_order_id,
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          setBusy("Confirming payment…");
          const confirmed = await confirmPayment(() => verifyPackOrderAction(order.order_id, response));
          if (confirmed.status === "paid") return done();
          if (confirmed.status === "refused") return fail(confirmed.error);
          // Paid but not confirmed yet: keep the button disabled so nobody pays twice.
          setError(CONFIRMING_LATER_MESSAGE);
          setBusy("Payment received, confirming…");
        },
        modal: { ondismiss: () => setBusy(null) },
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

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={busy !== null}
        aria-busy={busy !== null}
        className={`inline-flex w-full items-center justify-center rounded-xl px-5 font-semibold disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
          variant === "secondary"
            ? "min-h-11 border border-border bg-surface text-[15px] text-foreground hover:border-accent/50 hover:bg-accent/5"
            : "min-h-12 bg-accent text-base text-accent-foreground hover:bg-accent-hover"
        }`}
      >
        {busy ?? label}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
