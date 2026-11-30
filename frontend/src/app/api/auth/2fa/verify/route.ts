import { NextRequest, NextResponse } from "next/server";

import { authHeaders, finishAuth, MFA_COOKIE } from "@/lib/auth-flow";

/** Second sign-in step: the challenge cookie from the first step plus the
 * 6-digit code (or a backup code) becomes a real session. */
export async function POST(request: NextRequest) {
  const mfaToken = request.cookies.get(MFA_COOKIE)?.value;
  if (!mfaToken) {
    return NextResponse.json({ detail: "Your sign-in timed out. Please sign in again.", expired: true }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { code?: unknown };
  const code = typeof body.code === "string" ? body.code.trim().slice(0, 32) : "";

  const backendResponse = await fetch(`${process.env.API_URL}/api/auth/2fa/verify`, {
    method: "POST",
    headers: authHeaders(request),
    body: JSON.stringify({ mfa_token: mfaToken, code }),
  });

  if (!backendResponse.ok) {
    const error = (await backendResponse.json().catch(() => ({}))) as Record<string, unknown>;
    const detail =
      typeof error.detail === "string"
        ? error.detail
        : backendResponse.status === 422
          ? "Enter the 6-digit code from your app, or a backup code."
          : "That didn't work. Please try again.";
    return NextResponse.json(
      { detail, expired: backendResponse.status === 401 },
      { status: backendResponse.status },
    );
  }

  return finishAuth(await backendResponse.json());
}
