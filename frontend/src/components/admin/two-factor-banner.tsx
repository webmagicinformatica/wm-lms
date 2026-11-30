"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { CloseIcon, ShieldCheckIcon } from "@/components/ui/icons";

const KEY = "wm_2fa_banner_dismissed";
const listeners = new Set<() => void>();

function readDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Admins without two-step sign-in (P6-07): a nudge to set it up, which can
 * be dismissed for this browser session (it comes back next session). */
export function TwoFactorBanner() {
  const pathname = usePathname();
  // Server render and first paint: hidden, so it never flashes after dismissal.
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => true);
  if (dismissed || pathname === "/admin/security") return null;

  function dismiss() {
    try {
      window.sessionStorage.setItem(KEY, "1");
    } catch {
      /* private mode: just hide until the next navigation */
    }
    listeners.forEach((l) => l());
  }

  return (
    <div
      role="region"
      aria-label="Set up two-step sign-in"
      className="flex items-start gap-3 border-b border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-foreground sm:items-center sm:px-8"
    >
      <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 sm:mt-0 dark:text-amber-400" />
      <p className="min-w-0 flex-1">
        <span className="font-semibold">Protect your admin account.</span>{" "}
        Turn on two-step sign-in, so a stolen password alone can&apos;t get in.{" "}
        <Link href="/admin/security" className="font-semibold text-foreground underline underline-offset-2 hover:text-accent-hover">
          Set it up (2 minutes)
        </Link>
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss for this session"
        className="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
