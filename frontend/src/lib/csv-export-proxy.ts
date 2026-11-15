import "server-only";

import { NextRequest } from "next/server";

import { forwardedIpHeaders } from "@/lib/client-ip";
import { verifyAccessToken } from "@/lib/session";

/**
 * Streams an admin CSV from the backend to the browser as a download --
 * the shared body of the app/admin/<list>/export/route.ts handlers (same
 * flow as enrollments/export/route.ts). Only the whitelisted query params
 * are forwarded (repeatable ones like `ids` keep every value). The backend
 * re-checks the ADMIN role; this only saves a round-trip for anyone else.
 */
export async function proxyCsvExport(
  request: NextRequest,
  {
    backendPath,
    filenameBase,
    allowedParams,
    label,
  }: { backendPath: string; filenameBase: string; allowedParams: string[]; label: string },
): Promise<Response> {
  const token = request.cookies.get("access_token")?.value;
  const session = await verifyAccessToken(token);
  if (!session || session.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const forwarded = new URLSearchParams();
  for (const name of allowedParams) {
    for (const value of request.nextUrl.searchParams.getAll(name)) {
      if (value) forwarded.append(name, value);
    }
  }
  const qs = forwarded.toString();

  const backend = await fetch(`${process.env.API_URL}${backendPath}${qs ? `?${qs}` : ""}`, {
    headers: { Authorization: `Bearer ${token}`, ...forwardedIpHeaders(request.headers) },
    cache: "no-store",
  });
  if (!backend.ok) {
    return new Response(`Could not export ${label}`, { status: backend.status });
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(backend.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filenameBase}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
