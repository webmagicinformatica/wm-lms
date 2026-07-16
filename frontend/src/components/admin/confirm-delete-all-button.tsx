"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function ConfirmDeleteAllButton({
  action,
  confirmMessage,
  label = "Delete all",
}: {
  action: () => Promise<void>;
  confirmMessage: string;
  label?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleClick() {
    if (!window.confirm(confirmMessage)) return;
    startTransition(async () => {
      await action();
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleClick}
      className="rounded-md border border-border px-3 py-2 text-sm text-red-600 hover:bg-background disabled:opacity-50"
    >
      {isPending ? "Deleting..." : label}
    </button>
  );
}
