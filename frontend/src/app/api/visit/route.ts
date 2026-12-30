import { NextRequest, NextResponse } from "next/server";

/**
 * Page-view beacon for the daily report (backend app/services/site_visits.py).
 * Forwards the path, referrer, browser and the visitor's IP -- Cloudflare's
 * CF-Connecting-IP, else the first X-Forwarded-For entry -- so the backend
 * can count unique visitors per day. The IP is only hashed there, never
 * stored. Always answers 204: counting must never break a page.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as { path?: unknown; referrer?: unknown; automated?: unknown };
    const ip =
      request.headers.get("cf-connecting-ip") ??
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "";
    await fetch(`${process.env.API_URL}/api/public/visit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": request.headers.get("user-agent") ?? "",
        "X-Visitor-IP": ip,
        ...(request.headers.get("x-forwarded-for") ? { "X-Forwarded-For": request.headers.get("x-forwarded-for")! } : {}),
      },
      body: JSON.stringify({
        path: typeof body.path === "string" ? body.path.slice(0, 500) : "/",
        referrer: typeof body.referrer === "string" ? body.referrer.slice(0, 500) : "",
        automated: body.automated === true,
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    /* ignore */
  }
  return new NextResponse(null, { status: 204 });
}
