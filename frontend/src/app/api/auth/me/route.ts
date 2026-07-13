import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { verifyAccessToken } from "@/lib/session";

export async function GET() {
  const token = (await cookies()).get("access_token")?.value;
  const session = await verifyAccessToken(token);

  if (!session) {
    return NextResponse.json({ detail: "Not authenticated" }, { status: 401 });
  }

  return NextResponse.json({ userId: session.sub, role: session.role });
}
