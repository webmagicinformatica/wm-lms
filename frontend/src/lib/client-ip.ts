/**
 * Headers to forward the visitor's real IP when a Next.js route handler or
 * server action calls the backend directly at API_URL (backend:8000),
 * bypassing Caddy. Without this the backend's rate limiter would see the
 * frontend container's IP for every visitor and throttle them all as one.
 *
 * The incoming X-Forwarded-For was set by Caddy, which overwrites any
 * client-supplied value, so it can be trusted here. See
 * backend/app/core/rate_limit.py.
 */
export function forwardedIpHeaders(incoming: Headers): Record<string, string> {
  const forwarded = incoming.get("x-forwarded-for");
  return forwarded ? { "X-Forwarded-For": forwarded } : {};
}
