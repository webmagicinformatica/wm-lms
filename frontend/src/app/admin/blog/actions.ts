"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { actionErrorMessage } from "@/lib/action-error";
import { BlogPost, BlogPostStatus } from "@/lib/types";
import { parseTagNames } from "@/lib/tags";

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

export async function bulkSetBlogPostStatusAction(ids: string[], status: BlogPostStatus) {
  const result = await settleEach(ids, (id) =>
    apiFetch<BlogPost>(`/api/admin/blog/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  );
  revalidatePath("/admin/blog");
  return result;
}

export async function bulkDeleteBlogPostsAction(ids: string[]) {
  const result = await settleEach(ids, (id) => apiFetch<void>(`/api/admin/blog/${id}`, { method: "DELETE" }));
  revalidatePath("/admin/blog");
  return result;
}

function editPath(id: string) {
  return `/admin/blog/${id}/edit`;
}

function handleActionError(id: string | null, err: unknown): never {
  const message = actionErrorMessage(err);
  const target = id ? editPath(id) : "/admin/blog/new";
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

function buildBlogPostPayload(formData: FormData) {
  const categoryId = String(formData.get("category_id") ?? "");

  return {
    title: String(formData.get("title") ?? "").trim(),
    excerpt: String(formData.get("excerpt") ?? "").trim() || null,
    content: String(formData.get("content") ?? "") || null,
    thumbnail_url: String(formData.get("thumbnail_url") ?? "").trim() || null,
    // Related channel video (P6-06); the backend validates and normalises it.
    youtube_url: String(formData.get("youtube_url") ?? "").trim() || null,
    category_id: categoryId || null,
    tag_names: parseTagNames(String(formData.get("tags") ?? "")),
  };
}

export async function createBlogPostAction(formData: FormData) {
  const payload = buildBlogPostPayload(formData);
  if (!payload.title) return;

  let post: BlogPost;
  try {
    post = await apiFetch<BlogPost>("/api/admin/blog", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(null, err);
  }

  redirect(editPath(post.id));
}

export async function updateBlogPostAction(id: string, formData: FormData) {
  const payload = buildBlogPostPayload(formData);

  try {
    await apiFetch<BlogPost>(`/api/admin/blog/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }

  redirect(editPath(id));
}

export async function publishBlogPostAction(id: string, status: "DRAFT" | "PUBLISHED") {
  try {
    await apiFetch<BlogPost>(`/api/admin/blog/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function deleteBlogPostAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/blog/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect("/admin/blog");
}
