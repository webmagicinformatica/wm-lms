"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import { setAuthCookies } from "@/lib/auth-cookies";
import { requireRole } from "@/lib/dal";

/** Two-step sign-in (P6-07) for admins and instructors: Security page actions. */

export type TwoFactorSetup = { secret: string; otpauth_uri: string; qr_size: number; qr_path: string };
type Tokens = { access_token: string; refresh_token: string };

function revalidateSecurity() {
  revalidatePath("/admin/security");
  revalidatePath("/instructor/security");
  revalidatePath("/admin", "layout");
}

export async function startTwoFactorSetupAction(code?: string): Promise<ActionResult<TwoFactorSetup>> {
  await requireRole("ADMIN", "INSTRUCTOR");
  try {
    const data = await apiFetch<TwoFactorSetup>("/api/auth/2fa/setup", {
      method: "POST",
      body: JSON.stringify(code ? { code } : {}),
    });
    return { ok: true, data };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function enableTwoFactorAction(code: string): Promise<ActionResult<string[]>> {
  await requireRole("ADMIN", "INSTRUCTOR");
  try {
    const data = await apiFetch<{ backup_codes: string[]; tokens: Tokens }>("/api/auth/2fa/enable", {
      method: "POST",
      body: JSON.stringify({ code: code.trim() }),
    });
    // Sessions without the second step stop working once 2FA is on; this
    // browser gets fresh tokens that carry it.
    await setAuthCookies(data.tokens);
    revalidateSecurity();
    return { ok: true, data: data.backup_codes };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function regenerateBackupCodesAction(code: string): Promise<ActionResult<string[]>> {
  await requireRole("ADMIN", "INSTRUCTOR");
  try {
    const data = await apiFetch<{ backup_codes: string[] }>("/api/auth/2fa/backup-codes", {
      method: "POST",
      body: JSON.stringify({ code: code.trim() }),
    });
    revalidateSecurity();
    return { ok: true, data: data.backup_codes };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function disableTwoFactorAction(code: string): Promise<ActionResult> {
  await requireRole("INSTRUCTOR");
  try {
    const tokens = await apiFetch<Tokens>("/api/auth/2fa/disable", {
      method: "POST",
      body: JSON.stringify({ code: code.trim() }),
    });
    await setAuthCookies(tokens);
    revalidateSecurity();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}
