"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import {
  getPushPublicKeyAction,
  removePushSubscriptionAction,
  savePushSubscriptionAction,
} from "@/app/actions/push";
import { BellIcon, CloseIcon } from "@/components/ui/icons";

type State = "hidden" | "prompt" | "working" | "subscribed" | "denied" | "ios-install" | "error";

const DISMISS_KEY = "push-optin-dismissed-at";
const DISMISS_DAYS = 30;
// The landing pop-up comes back a week after "Not now".
const POPUP_DISMISS_KEY = "push-popup-dismissed-at";
const POPUP_DISMISS_DAYS = 7;
const POPUP_DELAY_MS = 3000;
// Pages where a pop-up would get in the way.
const POPUP_SKIP = /^\/(admin|instructor|login|signup|register|complete-profile|forgot-password|reset-password)(\/|$)/;
// Tells every opt-in on the page that the subscription changed.
const CHANGED_EVENT = "push-subscription-changed";

const COPY = {
  visitor: {
    title: "Hear about new courses first",
    text: "Get a notification when we publish a new free course. One note per launch, nothing else.",
  },
  student: {
    title: "Stay on track",
    text: "Get a nudge if you haven’t studied for a week, and hear about new courses first.",
  },
  // Right after enrolling: the moment students are most likely to say yes.
  popup: {
    title: "Get notified about new courses",
    text: "Free new courses and gentle study reminders, straight to this browser. No app needed, and you can turn it off anytime.",
  },
  course: {
    title: "Get reminders for this course?",
    text: "We’ll nudge you if you haven’t studied for a week. Works in this browser, no app needed.",
  },
};

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function isIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function recentlyDismissed(key = DISMISS_KEY, days = DISMISS_DAYS) {
  try {
    const at = Number(window.localStorage.getItem(key) || 0);
    return at > 0 && Date.now() - at < days * 24 * 3600 * 1000;
  } catch {
    return false;
  }
}

function toJSON(sub: PushSubscription) {
  const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  return { endpoint: json.endpoint, keys: json.keys };
}

/**
 * Asks for browser push permission only when the visitor clicks the button
 * (browsers penalise sites that prompt on page load), shows the current
 * state, and lets them turn it off. On iPhone/iPad, push needs the site
 * added to the Home Screen first, so that's what it explains there.
 *
 * variant "card": a dismissible card (hidden for 30 days after "Not now"),
 * shown only while there's something to do. "inline": one row that always
 * shows the state (used on the admin page). "popup": slides in a few
 * seconds after landing on any page (root layout) for browsers that haven't
 * been asked yet; its Allow button opens the browser's real prompt (Firefox
 * and Safari ignore prompts that aren't triggered by a click, and Chrome
 * quietens sites whose unprompted requests get dismissed). Comes back a week
 * after "Not now".
 */
export function PushOptIn({
  audience = "visitor",
  variant = "card",
  className,
}: {
  audience?: "visitor" | "student" | "course" | "popup";
  variant?: "card" | "inline" | "popup";
  /** Wrapper classes (spacing), applied only while something is shown. */
  className?: string;
}) {
  const [state, setState] = useState<State>("hidden");

  const pathname = usePathname();

  const detect = useCallback(async (): Promise<State> => {
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    let next: State = "hidden";
    if (!supported) {
      next = isIos() && !isStandalone() ? "ios-install" : "hidden";
    } else if (Notification.permission === "denied") {
      next = "denied";
    } else {
      try {
        const registration = await navigator.serviceWorker.getRegistration("/");
        const existing =
          Notification.permission === "granted" ? await registration?.pushManager.getSubscription() : null;
        if (existing) {
          next = "subscribed";
          // Keep the server copy fresh and linked to the account if they've
          // since logged in.
          void savePushSubscriptionAction(toJSON(existing), navigator.userAgent);
        } else {
          next = "prompt";
        }
      } catch {
        next = "prompt";
      }
    }
    if (variant === "card" && next !== "subscribed" && recentlyDismissed()) next = "hidden";
    if (variant === "card" && (next === "denied" || next === "subscribed")) next = "hidden";
    if (variant === "popup") {
      const askable = next === "prompt" || next === "ios-install";
      if (!askable || recentlyDismissed(POPUP_DISMISS_KEY, POPUP_DISMISS_DAYS)) next = "hidden";
    }
    return next;
  }, [variant]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const skip = variant === "popup" && POPUP_SKIP.test(pathname ?? "");
    (async () => {
      const next = skip ? "hidden" : await detect();
      if (cancelled) return;
      if (variant === "popup" && next !== "hidden") {
        timer = setTimeout(() => setState(next), POPUP_DELAY_MS);
      } else {
        setState(next);
      }
    })();
    // Another opt-in on the page subscribed/unsubscribed: refresh this one.
    async function onChanged() {
      const next = await detect();
      if (!cancelled) setState((prev) => (variant === "popup" && prev === "hidden" ? prev : next));
    }
    window.addEventListener(CHANGED_EVENT, onChanged);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      window.removeEventListener(CHANGED_EVENT, onChanged);
    };
  }, [variant, detect, pathname]);

  async function turnOn() {
    setState("working");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "prompt");
        return;
      }
      const key = await getPushPublicKeyAction();
      if (!key) throw new Error("no key");
      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const sub =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key),
        }));
      const saved = await savePushSubscriptionAction(toJSON(sub), navigator.userAgent);
      setState(saved ? "subscribed" : "error");
      if (saved) {
        window.dispatchEvent(new Event(CHANGED_EVENT));
        if (variant === "popup") setTimeout(() => setState("hidden"), 2500);
      }
    } catch {
      setState("error");
    }
  }

  async function turnOff() {
    setState("working");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const sub = await registration?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscriptionAction(sub.endpoint);
        await sub.unsubscribe();
      }
    } finally {
      setState("prompt");
      window.dispatchEvent(new Event(CHANGED_EVENT));
    }
  }

  function dismiss() {
    try {
      window.localStorage.setItem(variant === "popup" ? POPUP_DISMISS_KEY : DISMISS_KEY, String(Date.now()));
    } catch {
      /* storage unavailable */
    }
    setState("hidden");
  }

  if (state === "hidden") return null;
  const copy = COPY[audience];

  const message =
    state === "subscribed"
      ? "Notifications are on in this browser."
      : state === "denied"
        ? "Notifications are blocked for this site. You can allow them in your browser’s site settings."
        : state === "ios-install"
          ? "On iPhone or iPad, first add this site to your Home Screen (Share → Add to Home Screen), then open it from there to turn on notifications."
          : state === "error"
            ? "Couldn’t turn on notifications in this browser. Please try again."
            : copy.text;

  const action =
    state === "subscribed" ? (
      <button type="button" onClick={turnOff} className="text-sm font-medium text-muted underline hover:text-foreground">
        Turn off
      </button>
    ) : state === "prompt" || state === "error" || state === "working" ? (
      <button
        type="button"
        onClick={turnOn}
        disabled={state === "working"}
        className="shrink-0 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
      >
        {state === "working" ? "Turning on…" : "Turn on notifications"}
      </button>
    ) : null;

  if (variant === "popup") {
    return (
      <div
        role="dialog"
        aria-labelledby="push-popup-title"
        className="fixed inset-x-3 bottom-24 z-50 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[400px]"
      >
        <div className="relative flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-2xl">
          <div className="flex items-start gap-3 pr-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
              <BellIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p id="push-popup-title" className="font-semibold text-foreground">
                {state === "subscribed" ? "You’re all set" : copy.title}
              </p>
              <p className="mt-1 text-sm text-muted">
                {state === "subscribed" ? "We’ll let you know about new courses." : message}
              </p>
            </div>
          </div>
          {state !== "subscribed" && state !== "ios-install" && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={turnOn}
                disabled={state === "working"}
                className="flex-1 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                {state === "working" ? "Turning on…" : "Allow notifications"}
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="rounded-md border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background"
              >
                Not now
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  if (variant === "inline") {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
        <BellIcon className="h-5 w-5 shrink-0 text-accent" />
        <p className="min-w-0 flex-1 text-sm text-foreground">{message}</p>
        {action}
      </div>
    );
  }

  const card = (
    <aside
      aria-label="Notifications"
      className="relative flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 pr-12 sm:flex-row sm:items-center sm:gap-5"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
        <BellIcon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-foreground">{copy.title}</p>
        <p className="mt-0.5 text-sm text-muted">{message}</p>
      </div>
      {action}
      <button
        type="button"
        onClick={dismiss}
        aria-label="Not now"
        title="Not now"
        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground"
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    </aside>
  );
  return className ? <div className={className}>{card}</div> : card;
}
