"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { addToCartAction } from "@/app/cart/actions";
import { CartIcon } from "@/components/ui/icons";

type Target = { courseId: string } | { classroomId: string };

export function AddToCartButton({ target }: { target: Target }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  async function handleClick() {
    setPending(true);
    setError(null);
    const result = await addToCartAction("courseId" in target ? { courseId: target.courseId } : { classroomId: target.classroomId });
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setAdded(true);
    router.refresh();
  }

  if (added) {
    return (
      <button
        data-no-premium-gate
        onClick={() => router.push("/cart")}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-accent px-4 py-2 text-sm font-medium text-accent transition-colors hover:bg-accent/10"
      >
        <CartIcon className="h-4 w-4" />
        In your cart — view cart
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleClick}
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-background disabled:opacity-50"
      >
        <CartIcon className="h-4 w-4" />
        {pending ? "Adding..." : "Add to cart"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
