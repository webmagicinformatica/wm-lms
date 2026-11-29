import { NextRequest, NextResponse } from "next/server";

import { YOUTUBE_SUBSCRIBE_URL } from "@/lib/youtube";

/** /yt?from=<placement>: counts the click (best effort, never blocks for
 * long) and sends the visitor to the channel's subscribe confirmation. */
export async function GET(request: NextRequest) {
  const placement = (request.nextUrl.searchParams.get("from") ?? "other").slice(0, 32);
  try {
    await fetch(`${process.env.API_URL}/api/public/youtube-click`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placement }),
      signal: AbortSignal.timeout(2500),
    });
  } catch {
    // Counting is optional; the redirect isn't.
  }
  return NextResponse.redirect(YOUTUBE_SUBSCRIBE_URL, 302);
}
