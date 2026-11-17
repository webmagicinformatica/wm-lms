import { NextRequest } from "next/server";

import { forwardedIpHeaders } from "@/lib/client-ip";
import { verifyAccessToken } from "@/lib/session";

/**
 * Streams every lesson rating + review as a CSV to
 * the admin's browser as a download. The backend re-checks the ADMIN role;
 * this only saves a round-trip for anyone else.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;
  const session = await verifyAccessToken(token);
  if (!session || session.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const backend = await fetch(
    `${process.env.API_URL}/api/admin/ratings/export.csv${request.nextUrl.search}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        ...forwardedIpHeaders(request.headers),
      },
      cache: "no-store",
    },
  );
  if (!backend.ok) {
    return new Response("Could not export the ratings", {
      status: backend.status,
    });
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(backend.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="lesson-ratings-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
