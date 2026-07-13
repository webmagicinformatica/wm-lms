import "server-only";

import { jwtVerify } from "jose";

const encodedSecret = new TextEncoder().encode(process.env.JWT_SECRET_KEY);

export type Role = "ADMIN" | "INSTRUCTOR" | "STUDENT";

export type SessionPayload = {
  sub: string;
  role: Role;
  type: "access" | "refresh";
  // Absent on tokens issued before this claim existed — treat that
  // ambiguity as "has a phone" (fail open) rather than wrongly locking out
  // already-verified users until their token naturally expires.
  has_phone?: boolean;
};

/**
 * Verifies the JWT signature/expiry locally (no network call to the backend).
 * This is the "optimistic" check: it confirms the token was issued by our
 * backend and hasn't expired, but the backend still re-validates on every
 * API request it serves — this never grants data access by itself.
 */
export async function verifyAccessToken(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, encodedSecret);
    if (payload.type !== "access") return null;
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
