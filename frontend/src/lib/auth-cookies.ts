import "server-only";

import { cookies } from "next/headers";

const ACCESS_TOKEN_MAX_AGE = 30 * 60; // seconds, matches backend access token TTL
const REFRESH_TOKEN_MAX_AGE = 30 * 24 * 60 * 60; // seconds, matches backend refresh token TTL

export async function setAuthCookies(tokens: { access_token: string; refresh_token: string }) {
  const cookieStore = await cookies();

  cookieStore.set("access_token", tokens.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });
  cookieStore.set("refresh_token", tokens.refresh_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
}
