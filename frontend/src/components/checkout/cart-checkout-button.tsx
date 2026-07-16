"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createCartCheckoutAction, verifyCartCheckoutAction } from "@/app/cart/actions";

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

export function CartCheckoutButton({
  kind,
  itemCount,
  label,
}: {
  kind: "plan" | "orders";
  itemCount: number;
  label?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      const checkout = await createCartCheckoutAction(kind);

      if (checkout.status === "free") {
        router.push("/student/my-courses");
        router.refresh();
        return;
      }

      const isSubscription = !!checkout.razorpay_subscription_id;

      await loadRazorpayScript();

      const razorpay = new window.Razorpay({
        key: checkout.razorpay_key_id,
        // Razorpay Checkout takes either order_id (one-time) or
        // subscription_id (recurring mandate), never both -- a mixed cart
        // is checked out in two separate passes (kind="plan" then
        // kind="orders", or vice versa), so exactly one of these is ever
        // set on a given checkout response.
        ...(isSubscription
          ? { subscription_id: checkout.razorpay_subscription_id }
          : { amount: Math.round(Number(checkout.amount) * 100), order_id: checkout.razorpay_order_id }),
        currency: checkout.currency,
        name: "WebMagic Informatica",
        description: isSubscription
          ? "Monthly subscription"
          : `${itemCount} item${itemCount === 1 ? "" : "s"}`,
        handler: async (response: {
          razorpay_order_id?: string;
          razorpay_subscription_id?: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await verifyCartCheckoutAction(
              checkout.checkout_id,
              isSubscription
                ? { razorpaySubscriptionId: response.razorpay_subscription_id! }
                : { razorpayOrderId: response.razorpay_order_id! },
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
        disabled={pending || itemCount === 0}
        className="w-full rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
      >
        {pending ? "Processing..." : (label ?? "Checkout")}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
