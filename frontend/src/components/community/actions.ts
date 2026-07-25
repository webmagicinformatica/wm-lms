"use server";

import { apiFetch } from "@/lib/api-client";
import { CommunityPost, CommunityReport, CommunityScope } from "@/lib/types";

export async function createCommunityPostAction(payload: {
  scope: CommunityScope;
  course_id?: string;
  classroom_id?: string;
  lesson_id?: string;
  parent_id?: string;
  title?: string;
  tag_names?: string[];
  body: string;
}): Promise<CommunityPost> {
  return apiFetch<CommunityPost>("/api/community/posts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function setCommunityUpvoteAction(postId: string, upvoted: boolean): Promise<CommunityPost> {
  return apiFetch<CommunityPost>(`/api/community/posts/${postId}/upvote`, {
    method: "PUT",
    body: JSON.stringify({ upvoted }),
  });
}

export async function reportCommunityPostAction(postId: string, reason: string): Promise<CommunityReport> {
  return apiFetch<CommunityReport>(`/api/community/posts/${postId}/report`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function pinCommunityPostAction(postId: string, pinned: boolean): Promise<CommunityPost> {
  return apiFetch<CommunityPost>(`/api/community/posts/${postId}/pin`, {
    method: "PATCH",
    body: JSON.stringify({ pinned }),
  });
}

export async function removeCommunityPostAction(
  postId: string,
  reason: string | null,
): Promise<CommunityPost> {
  return apiFetch<CommunityPost>(`/api/community/posts/${postId}/remove`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}
