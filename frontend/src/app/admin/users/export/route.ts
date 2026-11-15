import { NextRequest } from "next/server";

import { forwardedIpHeaders } from "@/lib/client-ip";
import { verifyAccessToken } from "@/lib/session";

// The list's own filters/sort, plus `ids` (repeatable) for "export selected".
const FORWARDED_PARAMS = ["q", "role", "plan", "status", "sort", "order", "ids"] as const;

/**
 * Streams the backend's users CSV to the admin's browser as a download. The
 * backend re-checks the ADMIN role; this only saves a round-trip for anyone
 * else.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;
  const session = await verifyAccessToken(token);
  if (!session || session.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const query = new URLSearchParams();
  for (const key of FORWARDED_PARAMS) {
    for (const value of request.nextUrl.searchParams.getAll(key)) {
      if (value) query.append(key, value);
    }
  }
  const qs = query.toString();
  const backend = await fetch(`${process.env.API_URL}/api/admin/users/export.csv${qs ? `?${qs}` : ""}`, {
    headers: { Authorization: `Bearer ${token}`, ...forwardedIpHeaders(request.headers) },
    cache: "no-store",
  });
  if (!backend.ok) {
    return new Response("Could not export users", { status: backend.status });
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(backend.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="users-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
