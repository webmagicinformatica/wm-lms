import "server-only";

import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { setAuthCookies } from "@/lib/auth-cookies";
import { forwardedIpHeaders } from "@/lib/client-ip";

/** Holds the backend's short-lived two-step challenge between the password
 * (or Google / reset link) step and the code step. Not a session: the
 * backend and verifyAccessToken both refuse it as one. */
export const MFA_COOKIE = "mfa_pending";
const MFA_MAX_AGE = 5 * 60; // seconds, matches the backend challenge

/** Signed random device id for new-device alerts (admins/instructors). */
export const DEVICE_COOKIE = "wm_device";
const DEVICE_MAX_AGE = 400 * 24 * 60 * 60; // seconds (browser maximum)

type AuthPayload = {
  access_token?: string;
  refresh_token?: string;
  device_token?: string | null;
  mfa_required?: boolean;
  mfa_token?: string;
};

/** Headers for a sign-in call to the backend: the visitor's IP (rate
 * limits), their browser (new-device alert text), the country Cloudflare
 * already supplies (if any) and the device cookie. */
export function authHeaders(request: NextRequest): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...forwardedIpHeaders(request.headers),
    "X-Client-UA": (request.headers.get("user-agent") ?? "").slice(0, 400),
  };
  const country = request.headers.get("cf-ipcountry");
  if (country) headers["X-Client-Country"] = country.slice(0, 2);
  const device = request.cookies.get(DEVICE_COOKIE)?.value;
  if (device) headers["X-Device-Token"] = device.slice(0, 200);
  return headers;
}

/** Turns a successful first-step or verify response into cookies. Returns
 * `{ mfa_required: true }` when the account still needs its code. */
export async function finishAuth(payload: AuthPayload): Promise<NextResponse> {
  const cookieStore = await cookies();
  const secure = process.env.NODE_ENV === "production";

  if (payload.mfa_required && payload.mfa_token) {
    cookieStore.set(MFA_COOKIE, payload.mfa_token, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      path: "/api/auth",
      maxAge: MFA_MAX_AGE,
    });
    // Whoever was signed in before in this browser is signed out now.
    cookieStore.delete("access_token");
    cookieStore.delete("refresh_token");
    return NextResponse.json({ mfa_required: true });
  }

  if (!payload.access_token || !payload.refresh_token) {
    return NextResponse.json({ detail: "Sign-in failed. Please try again." }, { status: 502 });
  }
  await setAuthCookies({ access_token: payload.access_token, refresh_token: payload.refresh_token });
  cookieStore.delete({ name: MFA_COOKIE, path: "/api/auth" });
  if (payload.device_token) {
    cookieStore.set(DEVICE_COOKIE, payload.device_token, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: DEVICE_MAX_AGE,
    });
  }
  return NextResponse.json({ success: true });
}
