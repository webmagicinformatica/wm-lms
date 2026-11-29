"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import type { FeedCandidate, FeedSettings, FeedSource } from "@/lib/job-feed";

function refresh() {
  revalidatePath("/admin/job-feed", "layout");
}

export async function runFeedAction(sourceId?: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/admin/job-feed/run${sourceId ? `?source_id=${sourceId}` : ""}`, { method: "POST" });
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function decideAction(ids: string[], action: "approve" | "reject" | "requeue"): Promise<ActionResult<number>> {
  try {
    const r = await apiFetch<{ done: number }>("/api/admin/job-feed/candidates/decide", {
      method: "POST",
      body: JSON.stringify({ ids, action }),
    });
    refresh();
    revalidatePath("/admin/jobs");
    revalidatePath("/jobs");
    return { ok: true, data: r.done };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function loadCandidateAction(id: string): Promise<ActionResult<FeedCandidate>> {
  try {
    return { ok: true, data: await apiFetch<FeedCandidate>(`/api/admin/job-feed/candidates/${id}`) };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function addSourceAction(input: {
  company_name: string;
  ats: string;
  board_token: string;
  logo_url?: string;
}): Promise<ActionResult<FeedSource>> {
  try {
    const s = await apiFetch<FeedSource>("/api/admin/job-feed/sources", {
      method: "POST",
      body: JSON.stringify({ ...input, logo_url: input.logo_url || null }),
    });
    refresh();
    return { ok: true, data: s };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function updateSourceAction(
  id: string,
  patch: { company_name?: string; logo_url?: string | null; is_active?: boolean },
): Promise<ActionResult> {
  try {
    await apiFetch(`/api/admin/job-feed/sources/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function deleteSourceAction(id: string): Promise<ActionResult> {
  try {
    await apiFetch(`/api/admin/job-feed/sources/${id}`, { method: "DELETE" });
    refresh();
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function detectBoardAction(
  company: string,
): Promise<ActionResult<{ ats: string; board_token: string; total: number; india: number }[]>> {
  try {
    return { ok: true, data: await apiFetch(`/api/admin/job-feed/detect?company=${encodeURIComponent(company)}`) };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function saveFeedSettingsAction(input: {
  enabled: boolean;
  title_keywords: string;
  locations: string;
  include_remote: boolean;
  ai_daily_cap: number;
}): Promise<ActionResult<FeedSettings>> {
  try {
    const s = await apiFetch<FeedSettings>("/api/admin/job-feed/settings", { method: "PUT", body: JSON.stringify(input) });
    refresh();
    return { ok: true, data: s };
  } catch (err) {
    return handleActionError(err);
  }
}
