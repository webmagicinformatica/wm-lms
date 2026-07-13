"use server";

import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Milestone, MilestoneAwardAdmin, MilestoneTriggerType } from "@/lib/types";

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

export async function createMilestoneAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const triggerType = String(formData.get("trigger_type") ?? "") as MilestoneTriggerType;
  if (!title || !triggerType) return;
  const description = String(formData.get("description") ?? "").trim();
  const iconUrl = String(formData.get("icon_url") ?? "").trim();
  const learningPathId = String(formData.get("learning_path_id") ?? "").trim();

  try {
    await apiFetch<Milestone>("/api/admin/milestones", {
      method: "POST",
      body: JSON.stringify({
        title,
        trigger_type: triggerType,
        description: description || null,
        icon_url: iconUrl || null,
        points: numberOrNull(formData.get("points")) ?? 0,
        threshold: numberOrNull(formData.get("threshold")),
        learning_path_id: learningPathId || null,
      }),
    });
  } catch (err) {
    handleActionError("/admin/milestones")(err);
  }
  redirect("/admin/milestones");
}

export async function updateMilestoneAction(id: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const iconUrl = String(formData.get("icon_url") ?? "").trim();
  const learningPathId = String(formData.get("learning_path_id") ?? "").trim();

  try {
    await apiFetch<Milestone>(`/api/admin/milestones/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title: title || undefined,
        description: description || null,
        icon_url: iconUrl || null,
        points: numberOrNull(formData.get("points")) ?? undefined,
        threshold: numberOrNull(formData.get("threshold")),
        learning_path_id: learningPathId || null,
      }),
    });
  } catch (err) {
    handleActionError("/admin/milestones")(err);
  }
  redirect("/admin/milestones");
}

export async function deleteMilestoneAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/milestones/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError("/admin/milestones")(err);
  }
  redirect("/admin/milestones");
}

export async function awardMilestoneAction(id: string, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return;

  try {
    await apiFetch<MilestoneAwardAdmin>(`/api/admin/milestones/${id}/award`, {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  } catch (err) {
    handleActionError(`/admin/milestones/${id}/award`)(err);
  }
  redirect(`/admin/milestones/${id}/award`);
}

export async function revokeMilestoneAwardAction(milestoneId: string, awardId: string) {
  try {
    await apiFetch<MilestoneAwardAdmin>(`/api/admin/milestone-awards/${awardId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "REVOKED" }),
    });
  } catch (err) {
    handleActionError(`/admin/milestones/${milestoneId}/award`)(err);
  }
  redirect(`/admin/milestones/${milestoneId}/award`);
}

export async function reinstateMilestoneAwardAction(milestoneId: string, awardId: string) {
  try {
    await apiFetch<MilestoneAwardAdmin>(`/api/admin/milestone-awards/${awardId}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "AWARDED" }),
    });
  } catch (err) {
    handleActionError(`/admin/milestones/${milestoneId}/award`)(err);
  }
  redirect(`/admin/milestones/${milestoneId}/award`);
}
