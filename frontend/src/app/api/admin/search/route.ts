import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";

import { forwardedIpHeaders } from "@/lib/client-ip";

/**
 * Same-origin proxy for the admin command palette's search-as-you-type:
 * forwards the access_token cookie to the backend's ADMIN-only
 * /api/admin/search (which enforces the role). A route handler rather than
 * a Server Action so keystroke requests can run concurrently and be aborted.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ query: "", results: [] });

  const token = (await cookies()).get("access_token")?.value;
  if (!token) return NextResponse.json({ detail: "Not authenticated" }, { status: 401 });

  const backendResponse = await fetch(
    `${process.env.API_URL}/api/admin/search?q=${encodeURIComponent(q.slice(0, 100))}`,
    {
      headers: { Authorization: `Bearer ${token}`, ...forwardedIpHeaders(await headers()) },
      cache: "no-store",
      signal: request.signal,
    },
  );
  const body = await backendResponse.json().catch(() => ({}));
  return NextResponse.json(body, { status: backendResponse.status });
}
