import { NextRequest, NextResponse } from "next/server";

/**
 * Link in a come-back reminder (push or email): records the click on the
 * backend, then sends the student on to their course. Unknown or broken
 * links still land somewhere useful (My Learning).
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fallback = new URL("/student/my-courses", request.url);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.redirect(fallback);
  try {
    const res = await fetch(`${process.env.API_URL}/api/public/r/${id}`, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    const data = (await res.json()) as { url?: string };
    const target = data.url ? new URL(data.url) : fallback;
    // Only ever redirect to this site.
    const site = new URL(request.url);
    const safe = target.host === site.host || target.hostname.endsWith("webmagicinformatica.com") ? target : fallback;
    return NextResponse.redirect(safe);
  } catch {
    return NextResponse.redirect(fallback);
  }
}
