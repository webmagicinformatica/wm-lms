import "server-only";

import { cookies, headers as requestHeaders } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { forwardedIpHeaders } from "@/lib/client-ip";
import { expirePublicDataAfterWrite } from "@/lib/public-cache";

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(`API request failed with status ${status}`);
    this.status = status;
    this.body = body;
  }
}

/**
 * Calls the FastAPI backend from a Server Component or Server Action,
 * forwarding the caller's access_token cookie (if present) as a Bearer
 * token. Works for both public and authenticated endpoints — callers that
 * don't have a session simply get no Authorization header.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = (await cookies()).get("access_token")?.value;

  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  for (const [name, value] of Object.entries(forwardedIpHeaders(await requestHeaders()))) {
    headers.set(name, value);
  }

  const response = await fetch(`${process.env.API_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, body);
  }

  // Admin / course-editor writes refresh the cached public pages (P5-08).
  expirePublicDataAfterWrite(path, init.method);

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

/**
 * Like apiFetch, but for public detail pages keyed off a URL param (slug):
 * a missing/unpublished resource renders Next's not-found UI (404 status)
 * instead of an uncaught ApiError crashing the whole page with a generic
 * 500 error screen.
 */
export async function apiFetchOrNotFound<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await apiFetch<T>(path, init);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }
}

/**
 * Like apiFetch, but for an optional single resource (e.g. a student's own
 * profile that may not have been created yet): a 404 resolves to null
 * instead of throwing, so the caller can render a "create" vs "edit" state.
 */
export async function apiFetchOrNull<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  try {
    return await apiFetch<T>(path, init);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

/**
 * Like apiFetch, but tolerates a 401: the access_token cookie can be
 * cryptographically valid (right signature, not expired) yet still rejected
 * by the backend if it no longer resolves to a real user there — e.g. the
 * account was deleted, or the database was restored from a snapshot taken
 * under a different user id. Server Components can only verify the token
 * locally (no DB round trip), so that mismatch surfaces here, not earlier.
 * Callers that treat "no session" as a valid state (site-wide header) should
 * use this instead of the plain apiFetch to avoid a hard crash on a stale
 * cookie; callers that require a session should catch ApiError 401
 * themselves and redirect to /login.
 */
export async function apiFetchOrNullOn401<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  try {
    return await apiFetch<T>(path, init);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

/**
 * Unwraps one entry of a dashboard's Promise.allSettled batch: a fulfilled
 * call returns its value, a failed one is logged and returns null so only
 * the tile that depends on it degrades instead of the whole page erroring.
 * A 401 is never swallowed -- it means the session cookie no longer maps to
 * a real user (see apiFetchOrNullOn401), so it goes to /login like the
 * page-level guards do.
 */
export function settledOrNull<T>(result: PromiseSettledResult<T>, label: string): T | null {
  if (result.status === "fulfilled") return result.value;
  if (result.reason instanceof ApiError && result.reason.status === 401) {
    redirect("/login");
  }
  console.error(`Dashboard fetch failed: ${label}`, result.reason);
  return null;
}

/**
 * POSTs multipart form data (file uploads) to the backend with the caller's
 * session, like apiFetch (which always sends JSON). Throws ApiError on a
 * non-2xx response.
 */
export async function apiUpload<T>(path: string, body: FormData): Promise<T> {
  const token = (await cookies()).get("access_token")?.value;
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  for (const [name, value] of Object.entries(forwardedIpHeaders(await requestHeaders()))) {
    headers.set(name, value);
  }
  const response = await fetch(`${process.env.API_URL}${path}`, { method: "POST", body, headers, cache: "no-store" });
  const json = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, json);
  expirePublicDataAfterWrite(path, "POST");
  return json as T;
}
