"use server";

import { revalidatePath } from "next/cache";

import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import { apiFetch } from "@/lib/api-client";
import type { ServiceTokenCreated, ServiceTokenScope } from "@/lib/service-tokens";

const BASE = "/api/admin/service-tokens";
const PATH = "/admin/integrations";

/** A new token for the scope (replacing the old one), returned once for the admin to copy. */
export async function generateServiceTokenAction(scope: ServiceTokenScope): Promise<ActionResult<ServiceTokenCreated>> {
  try {
    const r = await apiFetch<ServiceTokenCreated>(`${BASE}/${scope}`, { method: "POST" });
    revalidatePath(PATH);
    return { ok: true, data: r };
  } catch (err) {
    return handleActionError(err, "Couldn't generate the token. Please try again.");
  }
}

export async function revokeServiceTokenAction(scope: ServiceTokenScope): Promise<ActionResult> {
  try {
    await apiFetch(`${BASE}/${scope}`, { method: "DELETE" });
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't revoke the token. Please try again.");
  }
}
