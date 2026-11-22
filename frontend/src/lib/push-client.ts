"use client";

import { getPushPublicKeyAction, savePushSubscriptionAction } from "@/app/actions/push";

/** Tells every push opt-in on the page that the subscription changed. */
export const PUSH_CHANGED_EVENT = "push-subscription-changed";

export function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function subscriptionToJSON(sub: PushSubscription) {
  const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  return { endpoint: json.endpoint, keys: json.keys };
}

/** Web Push works in this browser (iPhone/iPad only once added to the Home Screen). */
export function pushSupported() {
  return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
}

/** Subscribes this browser and saves it on the server. Needs permission
 * already granted. Resolves to whether it worked. */
export async function subscribeThisBrowser(): Promise<boolean> {
  const key = await getPushPublicKeyAction();
  if (!key) return false;
  const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  const sub =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }));
  const saved = await savePushSubscriptionAction(subscriptionToJSON(sub), navigator.userAgent);
  if (saved) window.dispatchEvent(new Event(PUSH_CHANGED_EVENT));
  return saved;
}

/**
 * Turns on notifications as part of another action the visitor just took
 * (e.g. "Notify me"). Must be called synchronously from the click/submit
 * handler: browsers only show the permission prompt in response to a user
 * gesture. Never throws; resolves to the outcome.
 */
export function enablePushFromGesture(): Promise<"subscribed" | "denied" | "unsupported" | "failed"> {
  if (!pushSupported()) return Promise.resolve("unsupported");
  if (Notification.permission === "denied") return Promise.resolve("denied");
  const permission = Notification.permission === "granted" ? Promise.resolve("granted" as NotificationPermission) : Notification.requestPermission();
  return permission
    .then(async (p) => (p !== "granted" ? "denied" : (await subscribeThisBrowser()) ? "subscribed" : "failed"))
    .catch(() => "failed" as const);
}
