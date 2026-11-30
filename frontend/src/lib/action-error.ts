import "server-only";

import { unstable_rethrow } from "next/navigation";

import { ApiError } from "@/lib/api-client";
import type { BulkActionResult } from "@/lib/action-result";

const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

/**
 * Turns a failed backend call into a human-readable message: FastAPI's
 * `detail` string, or the first validation error's `msg` for a 422.
 */
export function actionErrorMessage(err: unknown, fallback = FALLBACK_MESSAGE): string {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string" && detail) return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { msg?: unknown; loc?: unknown };
      if (typeof first?.msg === "string") {
        // A custom validator's message (ValueError) is written for people: show it as is.
        if (first.msg.startsWith("Value error, ")) return first.msg.slice("Value error, ".length);
        const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : null;
        return typeof field === "string" ? `${field}: ${first.msg}` : first.msg;
      }
    }
    if (err.status === 403) return "You don't have permission to do that.";
    if (err.status === 404) return "That item no longer exists.";
  }
  return fallback;
}

/**
 * Shared catch-block for admin Server Actions that return an ActionResult:
 *
 *   try { ... return { ok: true, data } } catch (err) { return handleActionError(err) }
 *
 * Next's own control-flow errors (redirect(), notFound()) are re-thrown so
 * they keep working inside the try block.
 */
export function handleActionError(err: unknown, fallback?: string): { ok: false; error: string } {
  unstable_rethrow(err);
  if (!(err instanceof ApiError)) console.error("admin action failed", err);
  return { ok: false, error: actionErrorMessage(err, fallback) };
}

/** Runs `fn` for every id independently and counts the outcomes. */
export async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>): Promise<BulkActionResult> {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}
