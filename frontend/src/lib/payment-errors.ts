/**
 * The backend answers 503 with this code when Razorpay didn't respond after
 * its retries (backend razorpay_client.PAYMENT_SLOW_CODE). Its `detail`
 * ("Payment service is slow, please try again.") is written for buyers, so
 * checkout shows it as is instead of a generic failure.
 */
export const PAYMENT_SLOW_CODE = "payment_provider_slow";
export const PAYMENT_SLOW_MESSAGE = "Payment service is slow, please try again.";

/** The buyer-facing message for a "payment provider slow" API error, else null. */
export function paymentSlowMessage(status: number, body: unknown): string | null {
  if (status !== 503) return null;
  const { code, detail } = (body ?? {}) as { code?: unknown; detail?: unknown };
  if (code !== PAYMENT_SLOW_CODE) return null;
  return typeof detail === "string" && detail ? detail : PAYMENT_SLOW_MESSAGE;
}
