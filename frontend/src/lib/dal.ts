import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { Role, verifyAccessToken } from "@/lib/session";

export const verifySession = cache(async () => {
  const token = (await cookies()).get("access_token")?.value;
  const payload = await verifyAccessToken(token);

  if (!payload) {
    redirect("/login");
  }

  return { userId: payload.sub, role: payload.role };
});

export async function requireRole(...allowedRoles: Role[]) {
  const session = await verifySession();
  if (!allowedRoles.includes(session.role)) {
    redirect("/login");
  }
  return session;
}

/**
 * Like verifySession, but never redirects — for public pages that
 * personalize when a session happens to be present (e.g. a course detail
 * page's CTA) without requiring login to view the page at all.
 */
export const getOptionalSession = cache(async () => {
  const token = (await cookies()).get("access_token")?.value;
  const payload = await verifyAccessToken(token);
  if (!payload) return null;
  return { userId: payload.sub, role: payload.role };
});
