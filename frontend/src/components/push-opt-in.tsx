"use client";

import { useEffect, useState } from "react";

import {
  getPushPublicKeyAction,
  removePushSubscriptionAction,
  savePushSubscriptionAction,
} from "@/app/actions/push";
import { BellIcon, CloseIcon } from "@/components/ui/icons";

type State = "hidden" | "prompt" | "working" | "subscribed" | "denied" | "ios-install" | "error";

const DISMISS_KEY = "push-optin-dismissed-at";
const DISMISS_DAYS = 30;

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

function recentlyDismissed() {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 3600 * 1000;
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
 * shows the state (used on the admin page).
 */
export function PushOptIn({
  audience = "visitor",
  variant = "card",
  className,
}: {
  audience?: "visitor" | "student" | "course";
  variant?: "card" | "inline";
  /** Wrapper classes (spacing), applied only while something is shown. */
  className?: string;
}) {
  const [state, setState] = useState<State>("hidden");

  useEffect(() => {
    let cancelled = false;
    (async () => {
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
      if (!cancelled) setState(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [variant]);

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
    }
  }

  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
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
