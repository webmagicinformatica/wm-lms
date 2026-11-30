"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";

const PATH = "/admin/errors";
const DATE = /^\d{4}-\d{2}-\d{2}$/;

type ClearResult = { count: number; before: string | null };

/** Clears the whole log, or (with `before`, an India date YYYY-MM-DD) only the
 * errors logged before that day started. Returns how many were deleted. */
export async function clearErrorsAction(before?: string): Promise<ActionResult<number>> {
  try {
    if (before !== undefined && !DATE.test(before)) return { ok: false, error: "Pick a date first." };
    const query = before ? `?before=${before}` : "";
    const result = await apiFetch<ClearResult | undefined>(`/api/admin/errors${query}`, { method: "DELETE" });
    revalidatePath(PATH);
    return { ok: true, data: result?.count ?? 0 };
  } catch (err) {
    return handleActionError(err);
  }
}

/** How many errors "Clear errors before" would delete, for the confirm. */
export async function countErrorsBeforeAction(before: string): Promise<ActionResult<number>> {
  try {
    if (!DATE.test(before)) return { ok: false, error: "Pick a date first." };
    const result = await apiFetch<ClearResult>(`/api/admin/errors/count?before=${before}`);
    return { ok: true, data: result.count };
  } catch (err) {
    return handleActionError(err);
  }
}
