"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createOrderAction, verifyOrderAction } from "@/app/courses/[slug]/actions";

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
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      const order = await createOrderAction(courseId);

      if (order.status === "free") {
        router.push("/student/my-courses");
        return;
      }

      await loadRazorpayScript();

      const razorpay = new window.Razorpay({
        key: order.razorpay_key_id,
        amount: Math.round(Number(order.amount) * 100),
        currency: order.currency,
        name: "LMS",
        description: courseTitle,
        order_id: order.razorpay_order_id,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await verifyOrderAction(
              order.order_id,
              response.razorpay_order_id,
              response.razorpay_payment_id,
              response.razorpay_signature,
            );
            router.push("/student/my-courses");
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
        disabled={pending}
        className="w-full rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
      >
        {pending ? "Processing..." : isFree ? "Enroll for free" : "Buy course"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
