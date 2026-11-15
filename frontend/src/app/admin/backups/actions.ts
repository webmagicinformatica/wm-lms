"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { actionErrorMessage, handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import { BackupSettings, DbBackup } from "@/lib/types";

const PATH = "/admin/backups";

function redirectWithError(err: unknown): never {
  redirect(`${PATH}?error=${encodeURIComponent(actionErrorMessage(err))}`);
}

export async function updateBackupSettingsAction(formData: FormData) {
  const payload = {
    is_enabled: formData.get("is_enabled") === "on",
    frequency: formData.get("frequency"),
    hour_utc: Number(formData.get("hour_utc")),
    retention_count: Number(formData.get("retention_count")),
  };

  try {
    await apiFetch<BackupSettings>("/api/admin/backups/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    redirectWithError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Backup schedule saved.")}`);
}

/** Starts a backup; the backend returns the RUNNING row at once and does the
 * dump in the background, so the UI polls until it settles. */
export async function runBackupAction(): Promise<ActionResult<DbBackup>> {
  try {
    const backup = await apiFetch<DbBackup>("/api/admin/backups/run", { method: "POST" });
    revalidatePath(PATH);
    return { ok: true, data: backup };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteBackupAction(id: string): Promise<ActionResult> {
  try {
    await apiFetch<void>(`/api/admin/backups/${id}`, { method: "DELETE" });
    revalidatePath(PATH);
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}
