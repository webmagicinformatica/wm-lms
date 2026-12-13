"use server";

/** Server Actions for the certification "Exam domains" panel (Phase 8c, Map with AI). */
import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { safeApiPath } from "@/lib/safe-api-path";
import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import { PATH_AI_API, editHref } from "@/lib/path-ai";

/**
 * "Save domains": apply writes the names and weights, keeping each domain's
 * "covered in" course (the one on file, else the first covering track
 * course). 409 when the map has no domains; the detail is shown.
 */
export async function applyDomainsProposalAction(id: string, certificationId: string): Promise<ActionResult> {
  try {
    await apiFetch(`${PATH_AI_API}${safeApiPath(`/proposals/${id}/apply`)}`, { method: "POST", body: JSON.stringify({}) });
    revalidatePath(editHref("certification", certificationId));
    revalidatePath("/certifications", "layout");
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't save the domains.");
  }
}
