"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { CommunityPost, CommunityReport, CommunityReportStatus, CommunityUserBan } from "@/lib/types";

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

async function resolveReport(reportId: string, status: CommunityReportStatus): Promise<CommunityReport> {
  const report = await apiFetch<CommunityReport>(`/api/admin/community/reports/${reportId}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  revalidatePath("/admin/community");
  return report;
}

export async function resolveCommunityReportAction(reportId: string): Promise<CommunityReport> {
  return resolveReport(reportId, "RESOLVED");
}

export async function dismissCommunityReportAction(reportId: string): Promise<CommunityReport> {
  return resolveReport(reportId, "DISMISSED");
}

export async function bulkResolveCommunityReportsAction(ids: string[]) {
  const result = await settleEach(ids, (id) => resolveReport(id, "RESOLVED"));
  revalidatePath("/admin/community");
  return result;
}

export async function bulkDismissCommunityReportsAction(ids: string[]) {
  const result = await settleEach(ids, (id) => resolveReport(id, "DISMISSED"));
  revalidatePath("/admin/community");
  return result;
}

export async function removeCommunityPostAction(postId: string, reason: string | null): Promise<CommunityPost> {
  const post = await apiFetch<CommunityPost>(`/api/community/posts/${postId}/remove`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
  revalidatePath("/admin/community");
  revalidatePath("/admin/community/posts");
  return post;
}

export async function pinCommunityPostAdminAction(postId: string, pinned: boolean): Promise<CommunityPost> {
  const post = await apiFetch<CommunityPost>(`/api/community/posts/${postId}/pin`, {
    method: "PATCH",
    body: JSON.stringify({ pinned }),
  });
  revalidatePath("/admin/community/posts");
  return post;
}

export async function setCommunityUserBanAction(userId: string, banned: boolean): Promise<CommunityUserBan> {
  const result = await apiFetch<CommunityUserBan>(`/api/admin/community/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ banned }),
  });
  revalidatePath("/admin/community/posts");
  return result;
}
