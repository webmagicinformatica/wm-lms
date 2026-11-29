import { decodeJwt } from "jose";
import { NextRequest, NextResponse } from "next/server";

import { legacyRedirectTarget } from "@/lib/legacy-redirects";
import { Role, SessionPayload, verifyAccessToken } from "@/lib/session";

const ROLE_PATH_PREFIX: Record<Role, string> = {
  ADMIN: "/admin",
  INSTRUCTOR: "/instructor",
  STUDENT: "/student",
};

const PROTECTED_PREFIXES = Object.values(ROLE_PATH_PREFIX);

// Paths a signed-in STUDENT with no phone number on file must still be able
// to reach — the gate page itself plus auth plumbing — so the gate doesn't
// lock them out of completing it (or logging out).
const PHONE_GATE_EXEMPT_PREFIXES = ["/complete-profile", "/login", "/signup", "/api"];

const ACCESS_TOKEN_MAX_AGE = 30 * 60; // seconds, matches backend access token TTL
const REFRESH_TOKEN_MAX_AGE = 30 * 24 * 60 * 60; // seconds, matches backend refresh token TTL

// Renew the access token this long before it expires, so a page render or
// API call never starts with a token that runs out halfway through.
const RENEW_BEFORE_SECONDS = 5 * 60;

type RefreshedTokens = { access_token: string; refresh_token: string };

function expiresSoon(token: string | undefined): boolean {
  if (!token) return true;
  try {
    const { exp } = decodeJwt(token);
    return typeof exp !== "number" || exp - Date.now() / 1000 < RENEW_BEFORE_SECONDS;
  } catch {
    return true;
  }
}

/** Continue to the page with the renewed tokens: the browser gets the new
 * cookies, and this same request's Cookie header is updated so server
 * components and API calls during this render already see them. */
function nextWithTokens(request: NextRequest, tokens: RefreshedTokens): NextResponse {
  request.cookies.set("access_token", tokens.access_token);
  request.cookies.set("refresh_token", tokens.refresh_token);
  const headers = new Headers(request.headers);
  headers.set("cookie", request.cookies.toString());
  return withAuthCookies(NextResponse.next({ request: { headers } }), tokens);
}

/**
 * A cookie's has_phone=false claim can be stale — e.g. the number was added
 * from another tab/device, so a fresh token exists but this cookie predates
 * it. Before gating on it, try minting a current token pair from the
 * refresh_token cookie (backend re-derives has_phone from the DB on every
 * refresh — see _issue_token_pair). Returns null if there's no refresh
 * token or the backend rejects it, in which case the caller falls back to
 * gating on the stale claim as before.
 */
async function tryRefresh(request: NextRequest): Promise<{ tokens: RefreshedTokens; session: SessionPayload } | null> {
  const refreshToken = request.cookies.get("refresh_token")?.value;
  if (!refreshToken) return null;

  try {
    const res = await fetch(new URL("/api/auth/refresh", process.env.API_URL).toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) return null;

    const tokens = (await res.json()) as RefreshedTokens;
    const session = await verifyAccessToken(tokens.access_token);
    if (!session) return null;
    return { tokens, session };
  } catch {
    return null;
  }
}

function withAuthCookies(response: NextResponse, tokens: RefreshedTokens): NextResponse {
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set("access_token", tokens.access_token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });
  response.cookies.set("refresh_token", tokens.refresh_token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
  return response;
}

async function handle(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get("access_token")?.value;
  let session = await verifyAccessToken(token);
  let refreshedTokens: RefreshedTokens | null = null;

  // The access token lives 30 minutes; the refresh token 30 days. Renew the
  // access token whenever it's missing, expired or about to expire, so people
  // stay logged in while they use the site (each renewal also extends the
  // refresh token). Without this, everyone was logged out 30 minutes after
  // logging in.
  // Never on the auth routes themselves: renewing during logout would log
  // the user straight back in.
  const isAuthRoute = pathname.startsWith("/api/auth/");
  if (!isAuthRoute && request.cookies.has("refresh_token") && (!session || expiresSoon(token))) {
    const refreshed = await tryRefresh(request);
    if (refreshed) {
      refreshedTokens = refreshed.tokens;
      session = refreshed.session;
    }
  }

  const matchedPrefix = PROTECTED_PREFIXES.find((prefix) =>
    pathname.startsWith(prefix),
  );
  if (matchedPrefix) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
      return NextResponse.redirect(loginUrl);
    }

    const allowedPrefix = ROLE_PATH_PREFIX[session.role];
    const isOwnArea = pathname.startsWith(allowedPrefix);
    const isAdmin = session.role === "ADMIN";

    if (!isOwnArea && !isAdmin) {
      const response = NextResponse.redirect(new URL(allowedPrefix, request.url));
      return refreshedTokens ? withAuthCookies(response, refreshedTokens) : response;
    }
  }

  // Business rule: a STUDENT must have a mobile number on file before
  // browsing anything — enforced here, not just a UI modal, so a direct
  // URL can't skip it. `has_phone` rides the access token (see
  // core/security.create_token); `undefined` means the token predates this
  // claim, which we treat as "has a phone" rather than locking out already
  // -verified users until their token naturally expires.
  const isExempt = PHONE_GATE_EXEMPT_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  let needsPhoneGate = session?.role === "STUDENT" && session.has_phone === false && !isExempt;

  if (needsPhoneGate && !refreshedTokens) {
    // The claim might just be stale (e.g. the number was added from
    // another tab/device) — re-derive it from the DB via a token refresh
    // before committing to the redirect, so that case doesn't loop the user
    // back to a gate they've already cleared.
    const refreshed = await tryRefresh(request);
    if (refreshed) {
      refreshedTokens = refreshed.tokens;
      needsPhoneGate = refreshed.session.has_phone === false;
    }
  }

  if (needsPhoneGate) {
    const redirectUrl = new URL("/complete-profile", request.url);
    redirectUrl.searchParams.set("next", pathname + request.nextUrl.search);
    const response = NextResponse.redirect(redirectUrl);
    return refreshedTokens ? withAuthCookies(response, refreshedTokens) : response;
  }

  return refreshedTokens ? nextWithTokens(request, refreshedTokens) : NextResponse.next();
}

/** Referral links (/?ref=CODE, any page): remember the code for 30 days so
 * the sign-up that follows (email or Google) credits the referrer. The
 * first referrer wins; a code is never overwritten. */
export async function proxy(request: NextRequest) {
  // Old WordPress URLs: 301 to the closest live page (lib/legacy-redirects.ts).
  // Campaign tags (utm_*) and referral codes (ref) are kept, so the referral
  // cookie below is still set on the page they land on; WordPress query
  // strings are dropped.
  const legacyTarget = legacyRedirectTarget(request.nextUrl.pathname);
  if (legacyTarget) {
    const target = new URL(legacyTarget, request.url);
    for (const [key, value] of request.nextUrl.searchParams) {
      if (key.startsWith("utm_") || key === "ref") target.searchParams.set(key, value);
    }
    return NextResponse.redirect(target, 301);
  }

  const response = await handle(request);
  const ref = request.nextUrl.searchParams.get("ref");
  if (ref && /^[a-z0-9]{4,16}$/i.test(ref) && !request.cookies.has("wm_ref")) {
    response.cookies.set("wm_ref", ref.toLowerCase(), {
      maxAge: 30 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    });
  }
  return response;
}

export const config = {
  // sw.js, the app manifest and icons are fetched by the browser itself
  // (service worker, Add to Home Screen) and must never redirect.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|ads.txt|sw.js|manifest.webmanifest|icons/).*)"],
};
