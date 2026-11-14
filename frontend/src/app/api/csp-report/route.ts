import { NextRequest } from "next/server";

import { forwardedIpHeaders } from "@/lib/client-ip";

/**
 * Same-origin target for the CSP's report-uri/report-to (see next.config.ts),
 * so browsers can deliver reports without a cross-origin preflight. Relays
 * the raw report to the backend, which rate-limits and logs it.
 */
export async function POST(request: NextRequest) {
  const body = await request.text();
  if (body.length <= 16 * 1024) {
    await fetch(`${process.env.API_URL}/api/csp-report`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...forwardedIpHeaders(request.headers) },
      body,
    }).catch(() => undefined);
  }
  return new Response(null, { status: 204 });
}
