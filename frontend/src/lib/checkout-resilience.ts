/**
 * Checkout that survives a deploy (PAY-01, 24 Dec 2026).
 *
 * The buy buttons call Server Actions. Every frontend build gets new action
 * ids, so a page opened before a deploy can't call them afterwards: Next
 * throws an UnrecognizedActionError ("Server Action … was not found on the
 * server"). And while a deploy restarts the site (about a minute) every call
 * fails. Before this, a stale page showed "Something went wrong" on every
 * retry until the learner reloaded, and a verify call lost after payment left
 * the button spinning with no message.
 *
 * Now: starting checkout on a stale page reloads it; the verify after a
 * payment is retried for about 40 s, and if it still can't get through the
 * learner is told the payment will be confirmed automatically (the backend's
 * reconcile loop settles captured payments 5 to 15 minutes after checkout, and the
 * payment webhook usually sooner), so nobody pays twice.
 */

export const SITE_UPDATED_MESSAGE = "The site was just updated. Please reload the page and try again.";

export const CONFIRMING_LATER_MESSAGE =
  "Your payment went through, but we couldn't confirm it just now. It will be confirmed automatically within about 15 minutes; please don't pay again. If you still don't have access after that, contact support.";

/** Auto-pay is confirmed by Razorpay's subscription webhook, not the order reconcile loop. */
export const AUTOPAY_CONFIRMING_LATER_MESSAGE =
  "Your payment went through, but we couldn't confirm it just now. Please don't pay again: refresh this page in a few minutes, and contact support if Premium isn't on by then.";

/** True for the error Next throws when the page's Server Action ids are from an older build. */
export function isStaleAction(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return (
    err.name === "UnrecognizedActionError" ||
    /Server Action .* was not found on the server|failed-to-find-server-action/i.test(err.message)
  );
}

const RELOAD_KEY = "checkout-reloaded-at";

/** Reloads the page after a short pause so the message can be read, at most
 * once a minute (a page that is still stale after reloading won't loop). */
export function reloadSoon(ms = 1500): void {
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < 60_000) return;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // Storage blocked: reload anyway.
  }
  window.setTimeout(() => window.location.reload(), ms);
}

const RETRY_DELAYS_MS = [2_000, 5_000, 10_000, 20_000];

export type Confirmation = { status: "paid" } | { status: "later" } | { status: "refused"; error: string };

/**
 * Calls a verify action until it reports success, retrying failures that may
 * pass (thrown network errors, a site restarting, a 5xx, a lapsed login) a
 * few times. Verify is safe to repeat: the backend answers "paid" for an
 * order that is already paid. A refusal (`final`, a 4xx such as "Payment
 * doesn't match this order") is returned at once with the server's message.
 */
export async function confirmPayment(
  call: () => Promise<{ ok: true } | { ok: false; error: string; final?: boolean }>,
): Promise<Confirmation> {
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await call();
      if (result.ok) return { status: "paid" };
      if (result.final) return { status: "refused", error: result.error };
    } catch (err) {
      // A stale page can't reach the action at all; retrying won't help.
      if (isStaleAction(err)) return { status: "later" };
    }
    if (attempt >= RETRY_DELAYS_MS.length) return { status: "later" };
    await new Promise((resolve) => window.setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
  }
}
