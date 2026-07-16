"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { addToCartAction, createCartCheckoutAction, verifyCartCheckoutAction } from "@/app/cart/actions";
import { SubscriptionPlan } from "@/lib/types";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<void> {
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

const DEFAULT_CLASSES =
  "bg-accent text-accent-foreground hover:bg-accent-hover";

export function SubscribeButton({
  plan,
  planLabel,
  isLoggedIn,
  disabled,
  colorClassName,
}: {
  plan: SubscriptionPlan;
  planLabel: string;
  isLoggedIn: boolean;
  disabled?: boolean;
  /** Overrides the button's color classes (background/text/hover) while
   * keeping shape/sizing fixed -- lets each pricing card color-code its CTA
   * without duplicating the whole component. */
  colorClassName?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }

    setPending(true);
    setError(null);
    try {
      // Subscribing goes through the same cart machinery as courses/
      // classrooms (add item, checkout, verify) so a pending/unpaid
      // checkout shows up in the cart like any other purchase -- this
      // button just skips the "review your cart" step for a one-click feel.
      const added = await addToCartAction({ plan });
      if (added.error) {
        setError(added.error);
        setPending(false);
        return;
      }

      const checkout = await createCartCheckoutAction("plan");

      await loadRazorpayScript();

      const razorpay = new window.Razorpay({
        key: checkout.razorpay_key_id,
        subscription_id: checkout.razorpay_subscription_id,
        name: "WebMagic Informatica",
        description: `${planLabel} plan — monthly subscription`,
        handler: async (response: {
          razorpay_subscription_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await verifyCartCheckoutAction(
              checkout.checkout_id,
              { razorpaySubscriptionId: response.razorpay_subscription_id },
              response.razorpay_payment_id,
              response.razorpay_signature,
            );
            router.push("/student/my-courses");
            router.refresh();
          } catch {
            setError("Payment verification failed. Please contact support.");
          } finally {
            setPending(false);
          }
        },
        modal: {
          ondismiss: () => setPending(false),
        },
      });
      razorpay.open();
    } catch {
      setError("Something went wrong starting checkout. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleClick}
        disabled={pending || disabled}
        className={`w-full rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
          colorClassName ?? DEFAULT_CLASSES
        }`}
      >
        {pending ? "Processing..." : isLoggedIn ? `Subscribe to ${planLabel}` : "Log in to subscribe"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
