import { NextRequest, NextResponse } from "next/server";

import { setAuthCookies } from "@/lib/auth-cookies";
import { forwardedIpHeaders } from "@/lib/client-ip";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const backendResponse = await fetch(`${process.env.API_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...forwardedIpHeaders(request.headers) },
    body: JSON.stringify({ ...body, referral_code: request.cookies.get("wm_ref")?.value ?? null }),
  });

  if (!backendResponse.ok) {
    const error = await backendResponse.json().catch(() => ({}));
    return NextResponse.json(error, { status: backendResponse.status });
  }

  await setAuthCookies(await backendResponse.json());

  return NextResponse.json({ success: true });
}
