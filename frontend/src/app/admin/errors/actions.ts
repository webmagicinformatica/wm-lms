"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";

const PATH = "/admin/errors";

export async function clearErrorsAction(): Promise<ActionResult> {
  try {
    await apiFetch<void>("/api/admin/errors", { method: "DELETE" });
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}
