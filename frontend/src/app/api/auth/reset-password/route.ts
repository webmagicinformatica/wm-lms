import { NextRequest, NextResponse } from "next/server";

import { authHeaders, finishAuth } from "@/lib/auth-flow";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const backendResponse = await fetch(`${process.env.API_URL}/api/auth/reset-password`, {
    method: "POST",
    headers: authHeaders(request),
    body: JSON.stringify(body),
  });

  if (!backendResponse.ok) {
    const error = await backendResponse.json().catch(() => ({}));
    return NextResponse.json(error, { status: backendResponse.status });
  }

  // A reset link never skips two-step sign-in: { mfa_required: true } then.
  return finishAuth(await backendResponse.json());
}
