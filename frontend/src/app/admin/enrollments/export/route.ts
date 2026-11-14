import { NextRequest } from "next/server";

import { forwardedIpHeaders } from "@/lib/client-ip";
import { verifyAccessToken } from "@/lib/session";

/**
 * Streams the backend's enrollments CSV (name, email, phone, course, ...) to
 * the admin's browser as a download. The backend re-checks the ADMIN role;
 * this only saves a round-trip for anyone else.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;
  const session = await verifyAccessToken(token);
  if (!session || session.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const q = request.nextUrl.searchParams.get("q");
  const query = q ? `?q=${encodeURIComponent(q)}` : "";
  const backend = await fetch(`${process.env.API_URL}/api/admin/enrollments/export.csv${query}`, {
    headers: { Authorization: `Bearer ${token}`, ...forwardedIpHeaders(request.headers) },
    cache: "no-store",
  });
  if (!backend.ok) {
    return new Response("Could not export enrollments", { status: backend.status });
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(backend.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="enrollments-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
