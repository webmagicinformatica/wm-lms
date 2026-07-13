"use server";

import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Achievement, AchievementAwardAdmin, AchievementTriggerType } from "@/lib/types";

function handleActionError(path: string): (err: unknown) => never {
  return (err: unknown) => {
    let message = "Something went wrong. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${path}?error=${encodeURIComponent(message)}`);
  };
}

function numberOrNull(value: FormDataEntryValue | null): number | null {
  const trimmed = String(value ?? "").trim();
  return trimmed ? Number(trimmed) : null;
}

export async function createAchievementAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const triggerType = String(formData.get("trigger_type") ?? "") as AchievementTriggerType;
  if (!title || !triggerType) return;
  const description = String(formData.get("description") ?? "").trim();
  const iconUrl = String(formData.get("icon_url") ?? "").trim();

  try {
    await apiFetch<Achievement>("/api/admin/achievements", {
      method: "POST",
      body: JSON.stringify({
        title,
        trigger_type: triggerType,
        description: description || null,
        icon_url: iconUrl || null,
        points: numberOrNull(formData.get("points")) ?? 0,
        threshold: numberOrNull(formData.get("threshold")),
      }),
    });
  } catch (err) {
    handleActionError("/admin/achievements")(err);
  }
  redirect("/admin/achievements");
}

export async function updateAchievementAction(id: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const iconUrl = String(formData.get("icon_url") ?? "").trim();

  try {
    await apiFetch<Achievement>(`/api/admin/achievements/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: title || undefined,
        description: description || null,
        icon_url: iconUrl || null,
        points: numberOrNull(formData.get("points")) ?? undefined,
        threshold: numberOrNull(formData.get("threshold")),
      }),
    });
  } catch (err) {
    handleActionError("/admin/achievements")(err);
  }
  redirect("/admin/achievements");
}

export async function deleteAchievementAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/achievements/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError("/admin/achievements")(err);
  }
  redirect("/admin/achievements");
}

export async function awardAchievementAction(id: string, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return;

  try {
    await apiFetch<AchievementAwardAdmin>(`/api/admin/achievements/${id}/award`, {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  } catch (err) {
    handleActionError(`/admin/achievements/${id}/award`)(err);
  }
  redirect(`/admin/achievements/${id}/award`);
}

export async function revokeAchievementAwardAction(achievementId: string, awardId: string) {
  try {
    await apiFetch<AchievementAwardAdmin>(`/api/admin/achievement-awards/${awardId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "REVOKED" }),
    });
  } catch (err) {
    handleActionError(`/admin/achievements/${achievementId}/award`)(err);
  }
  redirect(`/admin/achievements/${achievementId}/award`);
}

export async function reinstateAchievementAwardAction(achievementId: string, awardId: string) {
  try {
    await apiFetch<AchievementAwardAdmin>(`/api/admin/achievement-awards/${awardId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "AWARDED" }),
    });
  } catch (err) {
    handleActionError(`/admin/achievements/${achievementId}/award`)(err);
  }
  redirect(`/admin/achievements/${achievementId}/award`);
}
