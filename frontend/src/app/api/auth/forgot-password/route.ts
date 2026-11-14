import { NextRequest, NextResponse } from "next/server";

import { forwardedIpHeaders } from "@/lib/client-ip";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const backendResponse = await fetch(`${process.env.API_URL}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...forwardedIpHeaders(request.headers) },
    body: JSON.stringify(body),
  });

  if (!backendResponse.ok) {
    const error = await backendResponse.json().catch(() => ({}));
    return NextResponse.json(error, { status: backendResponse.status });
  }

  return NextResponse.json({ success: true });
}
