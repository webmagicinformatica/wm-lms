"use server";

import { apiFetch } from "@/lib/api-client";

type BrowserSubscription = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

/** VAPID public key the browser needs to create a push subscription. */
export async function getPushPublicKeyAction(): Promise<string | null> {
  try {
    const { public_key } = await apiFetch<{ public_key: string }>("/api/push/public-key");
    return public_key || null;
  } catch {
    return null;
  }
}

/** Saves this browser's subscription; linked to the account when logged in
 * (apiFetch forwards the session cookie). */
export async function savePushSubscriptionAction(sub: BrowserSubscription, userAgent: string): Promise<boolean> {
  try {
    await apiFetch("/api/push/subscribe", {
      method: "POST",
      body: JSON.stringify({ endpoint: sub.endpoint, keys: sub.keys, user_agent: userAgent.slice(0, 500) }),
    });
    return true;
  } catch {
    return false;
  }
}

export async function removePushSubscriptionAction(endpoint: string): Promise<void> {
  try {
    await apiFetch("/api/push/unsubscribe", { method: "POST", body: JSON.stringify({ endpoint }) });
  } catch {
    /* best effort: the browser side is already unsubscribed */
  }
}
