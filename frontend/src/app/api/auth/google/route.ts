import { NextRequest, NextResponse } from "next/server";

import { authHeaders, finishAuth } from "@/lib/auth-flow";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const backendResponse = await fetch(`${process.env.API_URL}/api/auth/google`, {
    method: "POST",
    headers: authHeaders(request),
    body: JSON.stringify({ ...body, referral_code: request.cookies.get("wm_ref")?.value ?? null }),
  });

  if (!backendResponse.ok) {
    const error = await backendResponse.json().catch(() => ({}));
    return NextResponse.json(error, { status: backendResponse.status });
  }

  // Admins/instructors with two-step sign-in still get { mfa_required: true }.
  return finishAuth(await backendResponse.json());
}
