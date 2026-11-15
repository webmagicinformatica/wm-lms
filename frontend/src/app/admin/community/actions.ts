"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { handleActionError, settleEach } from "@/lib/action-error";
import type { ActionResult, BulkActionResult } from "@/lib/action-result";
import { CommunityPost, CommunityReport, CommunityReportStatus, CommunityUserBan } from "@/lib/types";

async function resolveReport(reportId: string, status: CommunityReportStatus): Promise<CommunityReport> {
  return apiFetch<CommunityReport>(`/api/admin/community/reports/${reportId}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

async function resolveReportAction(
  reportId: string,
  status: CommunityReportStatus,
): Promise<ActionResult<CommunityReport>> {
  try {
    const report = await resolveReport(reportId, status);
    revalidatePath("/admin/community");
    return { ok: true, data: report };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function resolveCommunityReportAction(reportId: string): Promise<ActionResult<CommunityReport>> {
  return resolveReportAction(reportId, "RESOLVED");
}

export async function dismissCommunityReportAction(reportId: string): Promise<ActionResult<CommunityReport>> {
  return resolveReportAction(reportId, "DISMISSED");
}

export async function bulkResolveCommunityReportsAction(ids: string[]): Promise<BulkActionResult> {
  const result = await settleEach(ids, (id) => resolveReport(id, "RESOLVED"));
  revalidatePath("/admin/community");
  return result;
}

export async function bulkDismissCommunityReportsAction(ids: string[]): Promise<BulkActionResult> {
  const result = await settleEach(ids, (id) => resolveReport(id, "DISMISSED"));
  revalidatePath("/admin/community");
  return result;
}

export async function removeCommunityPostAction(
  postId: string,
  reason: string | null,
): Promise<ActionResult<CommunityPost>> {
  try {
    const post = await apiFetch<CommunityPost>(`/api/community/posts/${postId}/remove`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    revalidatePath("/admin/community");
    revalidatePath("/admin/community/posts");
    return { ok: true, data: post };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function pinCommunityPostAdminAction(
  postId: string,
  pinned: boolean,
): Promise<ActionResult<CommunityPost>> {
  try {
    const post = await apiFetch<CommunityPost>(`/api/community/posts/${postId}/pin`, {
      method: "PATCH",
      body: JSON.stringify({ pinned }),
    });
    revalidatePath("/admin/community/posts");
    return { ok: true, data: post };
  } catch (err) {
    return handleActionError(err);
  }
}

export async function setCommunityUserBanAction(
  userId: string,
  banned: boolean,
): Promise<ActionResult<CommunityUserBan>> {
  try {
    const result = await apiFetch<CommunityUserBan>(`/api/admin/community/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ banned }),
    });
    revalidatePath("/admin/community/posts");
    return { ok: true, data: result };
  } catch (err) {
    return handleActionError(err);
  }
}
