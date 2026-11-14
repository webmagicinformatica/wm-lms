import { NextRequest } from "next/server";

import { forwardedIpHeaders } from "@/lib/client-ip";
import { verifyAccessToken } from "@/lib/session";

/**
 * Streams the coming-soon course waitlist CSV to
 * the admin's browser as a download. The backend re-checks the ADMIN role;
 * this only saves a round-trip for anyone else.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;
  const session = await verifyAccessToken(token);
  if (!session || session.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const backend = await fetch(`${process.env.API_URL}/api/admin/course-waitlist/export.csv`, {
    headers: { Authorization: `Bearer ${token}`, ...forwardedIpHeaders(request.headers) },
    cache: "no-store",
  });
  if (!backend.ok) {
    return new Response("Could not export the waitlist", { status: backend.status });
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(backend.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="course-waitlist-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
