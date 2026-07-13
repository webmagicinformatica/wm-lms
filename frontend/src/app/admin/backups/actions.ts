"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { BackupSettings, DbBackup } from "@/lib/types";

const PATH = "/admin/backups";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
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
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Backup schedule saved.")}`);
}

export async function runBackupAction(): Promise<DbBackup> {
  const backup = await apiFetch<DbBackup>("/api/admin/backups/run", { method: "POST" });
  revalidatePath(PATH);
  return backup;
}

export async function deleteBackupAction(id: string): Promise<void> {
  await apiFetch<void>(`/api/admin/backups/${id}`, { method: "DELETE" });
  revalidatePath(PATH);
}
