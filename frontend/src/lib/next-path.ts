/**
 * Where to send someone after they sign in, taken from `?next=` on the login
 * page. Only same-origin paths are accepted ("/courses/x"), never "//evil.com"
 * or "https://...", so the parameter can't be used as an open redirect.
 */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return null;
  if (raw.startsWith("/login") || raw.startsWith("/signup")) return null;
  return raw;
}

/** Reads and validates `?next=` from the current URL (client components only). */
export function nextPathFromLocation(): string | null {
  if (typeof window === "undefined") return null;
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}

/** "/login?next=<path>" for links that should return the visitor afterwards. */
export function loginHref(returnTo: string): string {
  return `/login?next=${encodeURIComponent(returnTo)}`;
}

/** "/signup?next=<path>": sign up, then come back (e.g. a readiness check). */
export function signupHref(returnTo: string): string {
  return `/signup?next=${encodeURIComponent(returnTo)}`;
}

/** The two-step sign-in code page, keeping where to go afterwards. */
export function verifyHref(next: string | null): string {
  return next ? `/login/verify?next=${encodeURIComponent(next)}` : "/login/verify";
}
