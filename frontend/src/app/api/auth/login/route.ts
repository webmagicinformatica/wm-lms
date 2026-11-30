import { NextRequest, NextResponse } from "next/server";

import { authHeaders, finishAuth } from "@/lib/auth-flow";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const backendResponse = await fetch(`${process.env.API_URL}/api/auth/login`, {
    method: "POST",
    headers: authHeaders(request),
    body: JSON.stringify(body),
  });

  if (!backendResponse.ok) {
    const error = await backendResponse.json().catch(() => ({}));
    return NextResponse.json(error, { status: backendResponse.status });
  }

  // Tokens, or { mfa_required: true } when two-step sign-in is on.
  return finishAuth(await backendResponse.json());
}
