"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { loadRazorpayScript, withTimeout } from "@/components/checkout/buy-course-button";
import { orderPremiumAction, verifyPremiumOrderAction } from "@/app/premium/actions";
import { formatMoney } from "@/lib/format-money";

const SLOW_MS = 30_000;

/** Monthly / yearly picker and Razorpay checkout for a Premium pass. */
export function PremiumCheckout({
  monthly,
  yearly,
  active,
  source = "premium-page",
}: {
  monthly: string;
  yearly: string;
  active: boolean;
  /** from= tag credited for the Get Premium click (P6-03 funnel). */
  source?: string;
}) {
  const router = useRouter();
  const [period, setPeriod] = useState<"monthly" | "yearly">("yearly");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const perMonthYearly = Math.round(Number(yearly) / 12);
  const saving = Math.round(100 - (100 * Number(yearly)) / (Number(monthly) * 12));

  async function buy() {
    setBusy("Starting checkout…");
    setError(null);
    try {
      const result = await withTimeout(orderPremiumAction(period), SLOW_MS);
      if (!result.ok) throw new Error(result.error);
      const order = result.data;
      if (!order.razorpay_order_id || !order.razorpay_key_id) {
        throw new Error("Online payment isn't available right now. Please try again later.");
      }
      await withTimeout(loadRazorpayScript(), SLOW_MS);
      setBusy("Complete payment in the window…");
      new window.Razorpay({
        key: order.razorpay_key_id,
        amount: Math.round(Number(order.amount) * 100),
        currency: order.currency,
        name: "WebMagic Informatica",
        description: period === "yearly" ? "Premium Career, 1 year" : "Premium Career, 30 days",
        order_id: order.razorpay_order_id,
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          setBusy("Confirming payment…");
          const verified = await verifyPremiumOrderAction(order.order_id, response);
          if (verified.ok) {
            setBusy("You're Premium! Setting up…");
            router.push("/student/onboarding");
          } else {
            setError(verified.error);
            setBusy(null);
          }
        },
        modal: { ondismiss: () => setBusy(null) },
      }).open();
    } catch (err) {
      setError(
        err instanceof Error && err.message !== "timeout"
          ? err.message
          : "This is taking longer than usual. Please check your connection and try again.",
      );
      setBusy(null);
    }
  }

  const option = (p: "monthly" | "yearly", title: string, price: string, note: string, badge?: string) => (
    <label
      className={`relative flex cursor-pointer flex-col gap-1 rounded-xl border p-4 ${
        period === p ? "border-accent bg-accent/10" : "border-border bg-background hover:border-accent/50"
      }`}
    >
      <input type="radio" name="period" className="sr-only" checked={period === p} onChange={() => setPeriod(p)} />
      {badge && (
        <span className="absolute -top-2.5 right-3 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">
          {badge}
        </span>
      )}
      <span className="text-sm font-semibold text-foreground">{title}</span>
      <span className="text-2xl font-bold text-foreground">{price}</span>
      <span className="text-xs text-muted">{note}</span>
    </label>
  );

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">Choose your pass</legend>
        {option("yearly", "1 year", formatMoney(yearly, "INR"), `≈ ₹${perMonthYearly}/month`, saving > 0 ? `Save ${saving}%` : undefined)}
        {option("monthly", "30 days", formatMoney(monthly, "INR"), "One-time, no auto-renewal")}
      </fieldset>
      <button
        type="button"
        onClick={buy}
        disabled={busy !== null}
        data-premium-click={source}
        className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-base font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-70"
      >
        {busy ?? (active ? "Extend Premium" : "Get Premium")}
      </button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <p className="text-xs text-muted">
        Prepaid pass, paid once by UPI, card or net banking. No auto-renewal. Buying again adds the time to your
        current Premium.
      </p>
    </div>
  );
}
