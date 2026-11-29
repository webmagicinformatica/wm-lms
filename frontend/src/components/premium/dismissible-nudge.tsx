"use client";

import { useState, useSyncExternalStore } from "react";

import { CloseIcon } from "@/components/ui/icons";

const CHANGE_EVENT = "dismissible-nudge-change";
const DAY_MS = 24 * 60 * 60 * 1000;

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function dismissedRecently(key: string, days: number) {
  try {
    const at = Number(window.localStorage.getItem(key) || 0);
    return at > 0 && Date.now() - at < days * DAY_MS;
  } catch {
    // Storage blocked (private mode, settings): just show the banner.
    return false;
  }
}

/**
 * Wraps an upgrade prompt (usually `UpgradeNudge`) with a close button. A
 * dismissal is remembered in this browser for `days`; if storage isn't
 * available the prompt simply shows, and closing it hides it for this visit.
 * The server render always shows it; the browser hides it after hydrating if
 * it was dismissed.
 */
export function DismissibleNudge({
  storageKey,
  days = 7,
  label = "Dismiss",
  children,
}: {
  storageKey: string;
  days?: number;
  /** Accessible name for the close button. */
  label?: string;
  children: React.ReactNode;
}) {
  const stored = useSyncExternalStore(
    subscribe,
    () => dismissedRecently(storageKey, days),
    () => false,
  );
  // Hides it right away, even when storage can't be written.
  const [closedThisVisit, setClosedThisVisit] = useState(false);

  if (stored || closedThisVisit) return null;

  function dismiss() {
    try {
      window.localStorage.setItem(storageKey, String(Date.now()));
    } catch {
      /* storage unavailable: hidden for this visit only */
    }
    setClosedThisVisit(true);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <div className="relative">
      {children}
      <button
        type="button"
        onClick={dismiss}
        aria-label={label}
        title={label}
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
