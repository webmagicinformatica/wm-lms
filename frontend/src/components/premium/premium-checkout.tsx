"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

import { loadRazorpayScript, withTimeout } from "@/components/checkout/buy-course-button";
import {
  orderPremiumAction,
  startPremiumAutopayAction,
  verifyPremiumAutopayAction,
  verifyPremiumOrderAction,
} from "@/app/premium/actions";
import {
  AUTOPAY_CONFIRMING_LATER_MESSAGE,
  CONFIRMING_LATER_MESSAGE,
  SITE_UPDATED_MESSAGE,
  confirmPayment,
  isStaleAction,
  reloadSoon,
} from "@/lib/checkout-resilience";
import { formatMoney } from "@/lib/format-money";
import type { AutopayStatus } from "@/lib/premium-status";

const SLOW_MS = 30_000;

type Choice = "autopay" | "monthly" | "yearly";

function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** The three ways to pay for Premium (P7): monthly auto-pay (a Razorpay
 * subscription: UPI AutoPay, card or e-mandate; the default), or a one-time
 * 30-day or 1-year pass. Auto-pay is left out when Razorpay isn't set up. */
export function PremiumCheckout({
  monthly,
  yearly,
  active,
  activeUntil = null,
  autopayAvailable = false,
  autopay = null,
  source = "premium-page",
}: {
  monthly: string;
  yearly: string;
  active: boolean;
  /** End of the member's current Premium, if any. */
  activeUntil?: string | null;
  autopayAvailable?: boolean;
  autopay?: AutopayStatus | null;
  /** from= tag credited for the Get Premium click (P6-03 funnel). */
  source?: string;
}) {
  const router = useRouter();
  const autopayOn = autopay?.state === "active";
  const paymentFailed = autopay?.state === "pending" || autopay?.state === "halted";
  // Turning auto-pay on again is how a member with a failed payment switches payment method.
  const offerAutopay = autopayAvailable && !autopayOn && autopay?.state !== "pending";
  const [choice, setChoice] = useState<Choice>(offerAutopay ? "autopay" : "yearly");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const perMonthYearly = Math.round(Number(yearly) / 12);
  const saving = Math.round(100 - (100 * Number(yearly)) / (Number(monthly) * 12));
  const monthlyMoney = formatMoney(monthly, "INR");

  function fail(err: unknown) {
    if (isStaleAction(err)) {
      // A page from before a deploy: Next's own error text isn't for buyers.
      setError(SITE_UPDATED_MESSAGE);
      reloadSoon();
      return;
    }
    setError(
      err instanceof Error && err.message !== "timeout"
        ? err.message
        : "This is taking longer than usual. Please check your connection and try again.",
    );
    setBusy(null);
  }

  async function startAutopay() {
    setBusy("Starting auto-pay…");
    setError(null);
    try {
      const result = await withTimeout(startPremiumAutopayAction(), SLOW_MS);
      if (!result.ok) throw new Error(result.error);
      const start = result.data;
      await withTimeout(loadRazorpayScript(), SLOW_MS);
      setBusy("Approve the mandate in the window…");
      new window.Razorpay({
        key: start.key_id,
        subscription_id: start.subscription_id,
        name: "WebMagic Informatica",
        description: `${start.name}, monthly auto-pay`,
        handler: async (response: {
          razorpay_subscription_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setBusy("Confirming payment…");
          const confirmed = await confirmPayment(() => verifyPremiumAutopayAction(response));
          if (confirmed.status === "paid") {
            setBusy("You're Premium! Setting up…");
            router.push(active ? "/student/profile?tab=security#premium" : "/student/onboarding");
          } else if (confirmed.status === "refused") {
            setError(confirmed.error);
            setBusy(null);
          } else {
            // Paid but not confirmed yet: keep the button disabled so nobody pays twice.
            setError(AUTOPAY_CONFIRMING_LATER_MESSAGE);
            setBusy("Payment received, confirming…");
          }
        },
        modal: { ondismiss: () => setBusy(null) },
      }).open();
    } catch (err) {
      fail(err);
    }
  }

  async function buyPass(period: "monthly" | "yearly") {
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
        description: period === "yearly" ? "Premium, 1 year" : "Premium, 30 days",
        order_id: order.razorpay_order_id,
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          setBusy("Confirming payment…");
          const confirmed = await confirmPayment(() => verifyPremiumOrderAction(order.order_id, response));
          if (confirmed.status === "paid") {
            setBusy("You're Premium! Setting up…");
            router.push("/student/onboarding");
          } else if (confirmed.status === "refused") {
            setError(confirmed.error);
            setBusy(null);
          } else {
            setError(CONFIRMING_LATER_MESSAGE);
            setBusy("Payment received, confirming…");
          }
        },
        modal: { ondismiss: () => setBusy(null) },
      }).open();
    } catch (err) {
      fail(err);
    }
  }

  const option = (value: Choice, title: string, price: React.ReactNode, note: string, badge?: string) => (
    <label
      className={`relative flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
        choice === value ? "border-accent bg-accent/10 ring-1 ring-accent" : "border-border bg-background hover:border-accent/50"
      }`}
    >
      <input
        type="radio"
        name="premium-plan"
        value={value}
        className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
        checked={choice === value}
        onChange={() => setChoice(value)}
      />
      {badge && (
        <span className="absolute -top-2.5 right-3 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">
          {badge}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <span className="text-sm font-semibold text-foreground">{title}</span>
          <span className="text-lg font-bold text-foreground">{price}</span>
        </span>
        <span className="text-xs text-muted">{note}</span>
      </span>
    </label>
  );

  const passNote = "Prepaid pass, paid once by UPI, card or net banking. No auto-renewal. Buying again adds the time to your current Premium.";

  return (
    <div className="flex flex-col gap-4">
      {autopayOn && autopay && (
        <div id="autopay-status" className="flex flex-col gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">
          <span className="font-semibold text-emerald-800 dark:text-emerald-300">Monthly auto-pay is on</span>
          <span className="text-foreground">
            {autopay.next_charge_at
              ? `Next payment ${formatMoney(autopay.amount, "INR")} on ${day(autopay.next_charge_at)}.`
              : `Renews every month at ${formatMoney(autopay.amount, "INR")}.`}{" "}
            <Link href="/student/profile?tab=security#premium" className="font-semibold text-accent hover:text-accent-hover">
              Manage
            </Link>
          </span>
        </div>
      )}
      {paymentFailed && (
        <div role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-foreground">
          <strong>Your last auto-pay payment didn&apos;t go through.</strong>{" "}
          {autopay?.state === "pending"
            ? "Razorpay will try again. Check your UPI app or bank, or buy a pass below."
            : "Turn auto-pay on again with another payment method, or buy a pass."}
        </div>
      )}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-semibold text-foreground">
          {autopayOn ? "Add time with a one-time pass" : "Choose how to pay"}
        </legend>
        {offerAutopay &&
          option(
            "autopay",
            "Monthly auto-pay",
            <>
              {monthlyMoney}
              <span className="text-xs font-medium text-muted">/month</span>
            </>,
            "Renews every month by UPI AutoPay, card or e-mandate.",
            "Cancel anytime",
          )}
        {/* Owner, 13 Dec: no 30-day pass while monthly auto-pay is offered; it stays as the
            monthly choice only when auto-pay can't be offered (Razorpay not set up). */}
        {!offerAutopay && option("monthly", "30-day pass", monthlyMoney, "One-time payment, no auto-renewal")}
        {option(
          "yearly",
          "1-year pass",
          formatMoney(yearly, "INR"),
          `One-time payment, ≈ ₹${perMonthYearly}/month${saving > 0 ? ` · save ${saving}%` : ""}`,
        )}
      </fieldset>

      <button
        type="button"
        onClick={() => (choice === "autopay" ? startAutopay() : buyPass(choice))}
        disabled={busy !== null}
        data-premium-click={source}
        className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-center text-base font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-70"
      >
        {busy ??
          (choice === "autopay"
            ? `Start auto-pay · ${monthlyMoney}/month`
            : active
              ? "Extend Premium"
              : "Get Premium")}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {choice === "autopay" ? (
        <div className="flex flex-col gap-1.5 text-xs text-muted">
          {active && activeUntil && (
            <p className="rounded-lg border border-border bg-background p-2.5 text-sm text-foreground">
              You&apos;ll be charged {monthlyMoney} today and every month; these months are added after your current
              pass ends on {day(activeUntil)}.
            </p>
          )}
          <p>
            {monthlyMoney} is paid now and then once a month, through UPI AutoPay, your card or a bank e-mandate that you
            approve in the Razorpay window. Razorpay notifies you before each payment.
          </p>
          <p>
            Cancel anytime in My Profile: payments stop and you keep Premium until the end of the month you&apos;ve paid
            for.
          </p>
        </div>
      ) : (
        <p className="text-xs text-muted">{passNote}</p>
      )}
    </div>
  );
}
