import { NextRequest, NextResponse } from "next/server";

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

type RefreshedTokens = { access_token: string; refresh_token: string };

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

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get("access_token")?.value;
  const session = await verifyAccessToken(token);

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
      return NextResponse.redirect(new URL(allowedPrefix, request.url));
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
  let refreshedTokens: RefreshedTokens | null = null;

  if (needsPhoneGate) {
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

  const response = NextResponse.next();
  return refreshedTokens ? withAuthCookies(response, refreshedTokens) : response;
}

export const config = {
  // sw.js, the app manifest and icons are fetched by the browser itself
  // (service worker, Add to Home Screen) and must never redirect.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|sw.js|manifest.webmanifest|icons/).*)"],
};
