"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import { removeFromCartAction } from "@/app/cart/actions";
import { TrashIcon } from "@/components/ui/icons";

export function RemoveCartItemButton({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-label="Remove from cart"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await removeFromCartAction(itemId);
          router.refresh();
        })
      }
      className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-background hover:text-red-600 disabled:opacity-50"
    >
      <TrashIcon className="h-4 w-4" />
    </button>
  );
}
