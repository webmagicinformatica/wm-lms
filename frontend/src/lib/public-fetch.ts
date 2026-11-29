import "server-only";

import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { ApiError, apiFetch } from "@/lib/api-client";
import { PUBLIC_DATA_TAG } from "@/lib/public-cache";

/**
 * Cached reads of public catalog data (P5-08).
 *
 * Public pages used to ask the API for the same catalog data on every
 * request (header menu, footer, site switches, course lists...), which is
 * most of their time to first byte. Data that is the same for every visitor
 * is now kept in Next's data cache for {@link PUBLIC_REVALIDATE_SECONDS} and
 * refreshed in the background; anything about the visitor (enrollment,
 * progress, Premium status, cart) still goes through `apiFetch`, uncached.
 *
 * Admin changes show up at once: `apiFetch` expires the cache after any
 * successful admin or course-editor write (lib/public-cache.ts). Anything
 * else (e.g. a new enrollment count) shows within five minutes.
 */
export const PUBLIC_REVALIDATE_SECONDS = 300;

/**
 * GET a public endpoint with no cookie or Authorization header, cached for
 * five minutes. Only for endpoints whose response is identical for every
 * visitor. Throws ApiError on a non-2xx response, like `apiFetch`.
 */
export async function publicFetch<T>(path: string): Promise<T> {
  const response = await fetch(`${process.env.API_URL}${path}`, {
    headers: { Accept: "application/json" },
    // Never let a slow or unreachable API hang a page render.
    signal: AbortSignal.timeout(10_000),
    next: { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_DATA_TAG] },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, body);
  }
  return response.json() as Promise<T>;
}

/**
 * For endpoints that answer differently for a signed-in user (a course page
 * with the learner's progress, a draft an admin can preview, Premium
 * status): logged-out visitors, the people deciding whether to sign up,
 * get the shared cached copy; signed-in users get a fresh, personal answer.
 */
export async function visitorFetch<T>(path: string): Promise<T> {
  const signedIn = (await cookies()).has("access_token");
  return signedIn ? apiFetch<T>(path) : publicFetch<T>(path);
}

/** `visitorFetch` for a detail page keyed off a slug: a 404 renders the not-found page. */
export async function visitorFetchOrNotFound<T>(path: string): Promise<T> {
  try {
    return await visitorFetch<T>(path);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }
}
