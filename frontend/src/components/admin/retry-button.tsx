"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

/** Re-runs the current server render (router.refresh) -- for inline
 * "couldn't load" cards that shouldn't escalate to the error boundary. */
export function RetryButton({ label = "Try again" }: { label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={pending}
      aria-busy={pending}
      className="inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
    >
      {pending ? "Retrying…" : label}
    </button>
  );
}
