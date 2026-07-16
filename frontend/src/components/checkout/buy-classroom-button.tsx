"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { addToCartAction, createCartCheckoutAction, verifyCartCheckoutAction } from "@/app/cart/actions";
import { ClassroomBatch } from "@/lib/types";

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

export function BuyClassroomButton({
  classroomId,
  classroomTitle,
  isFree,
  batches = [],
}: {
  classroomId: string;
  classroomTitle: string;
  isFree: boolean;
  batches?: ClassroomBatch[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scheduledBatches = batches.filter((b) => b.status === "SCHEDULED");
  // No batch picker in the UI anymore -- silently enrolls into the earliest
  // scheduled batch, same as before when it was the select's default value.
  const selectedBatchId = scheduledBatches[0]?.id ?? "";

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      // Goes through the same cart machinery as the cart page (add item,
      // checkout, verify) so a checkout that's started but never paid for
      // shows up in the cart instead of vanishing -- this button just skips
      // the "review your cart" step for a one-click feel.
      const added = await addToCartAction({
        classroomId,
        classroomBatchId: selectedBatchId || undefined,
      });
      if (added.error) {
        setError(added.error);
        setPending(false);
        return;
      }

      const checkout = await createCartCheckoutAction("orders");

      if (checkout.status === "free") {
        router.push("/student/my-courses");
        router.refresh();
        return;
      }

      await loadRazorpayScript();

      const razorpay = new window.Razorpay({
        key: checkout.razorpay_key_id,
        amount: Math.round(Number(checkout.amount) * 100),
        currency: checkout.currency,
        name: "WebMagic Informatica",
        description: classroomTitle,
        order_id: checkout.razorpay_order_id,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await verifyCartCheckoutAction(
              checkout.checkout_id,
              { razorpayOrderId: response.razorpay_order_id },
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
        disabled={pending || (scheduledBatches.length === 0 && batches.length > 0)}
        className="w-full rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
      >
        {pending ? "Processing..." : isFree ? "Enroll for free" : "Enroll for classroom"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
