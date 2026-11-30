import { randomBytes } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

const ANON_COOKIE = "wm_aid";
const ANON_MAX_AGE = 180 * 24 * 60 * 60; // seconds

/**
 * Get Premium click beacon (P6-03, components/premium-click-beacon.tsx).
 * Forwards `{from, path}` to the backend with the visitor's session (so a
 * signed-in click is stored by user id) and, always, a random first-party
 * id from the `wm_aid` cookie, which the backend only stores hashed. The id
 * is sent even with a session, so a click still counts (anonymously) when
 * the access token has expired, e.g. after a long time on one page.
 * Always answers 204: tracking must never break a click.
 */
export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 204 });
  try {
    const body = (await request.json().catch(() => ({}))) as { from?: unknown; path?: unknown };
    const token = request.cookies.get("access_token")?.value;
    let anonId = request.cookies.get(ANON_COOKIE)?.value ?? "";
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(anonId)) {
      anonId = randomBytes(18).toString("base64url");
      response.cookies.set(ANON_COOKIE, anonId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: ANON_MAX_AGE,
      });
    }
    const forwarded = request.headers.get("x-forwarded-for");
    await fetch(`${process.env.API_URL}/api/public/premium-click`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Client-UA": request.headers.get("user-agent") ?? "",
        "X-Anon-Id": anonId,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(forwarded ? { "X-Forwarded-For": forwarded } : {}),
      },
      body: JSON.stringify({
        from: typeof body.from === "string" ? body.from.slice(0, 100) : "",
        path: typeof body.path === "string" ? body.path.slice(0, 500) : "/",
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    /* ignore */
  }
  return response;
}
