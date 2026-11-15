"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { useToast } from "@/components/ui/toast";
import {
  pinCommunityPostAdminAction,
  removeCommunityPostAction,
  setCommunityUserBanAction,
} from "@/app/admin/community/actions";
import { CommunityPostAdmin } from "@/lib/types";

// Pins locale + timeZone explicitly to avoid a hydration mismatch (React
// error #418) -- see components/lesson-viewer/quiz-player.tsx's
// formatAttemptDate for the full explanation.
function formatPostDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

function scopeTarget(post: CommunityPostAdmin): string {
  if (post.scope === "COURSE") return post.course_title ?? "—";
  if (post.scope === "CLASSROOM") return post.classroom_title ?? "—";
  if (post.scope === "LESSON") return post.lesson_title ?? "—";
  return "Global";
}

export function AdminCommunityPostsTable({ posts: initialPosts }: { posts: CommunityPostAdmin[] }) {
  const [posts, setPosts] = useState(initialPosts);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function updatePost(id: string, patch: Partial<CommunityPostAdmin>) {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function togglePin(post: CommunityPostAdmin) {
    startTransition(async () => {
      const result = await pinCommunityPostAdminAction(post.id, !post.is_pinned);
      if (toast.fromResult(result, result.ok && result.data.is_pinned ? "Post pinned." : "Post unpinned.")) {
        updatePost(post.id, { is_pinned: result.data.is_pinned });
      }
    });
  }

  function removePost(post: CommunityPostAdmin) {
    if (!window.confirm("Remove this post? It will show as removed to non-moderators.")) return;
    startTransition(async () => {
      const result = await removeCommunityPostAction(post.id, "Removed by admin");
      if (toast.fromResult(result, "Post removed.")) {
        updatePost(post.id, { is_removed: result.data.is_removed, removed_reason: result.data.removed_reason });
      }
    });
  }

  function toggleBan(post: CommunityPostAdmin) {
    const nextBanned = !post.author_banned;
    if (nextBanned && !window.confirm(`Ban ${post.author_name} from posting in Community?`)) return;
    startTransition(async () => {
      const result = await setCommunityUserBanAction(post.author_id, nextBanned);
      const done = nextBanned ? `${post.author_name} is banned from Community.` : `${post.author_name} can post again.`;
      if (!toast.fromResult(result, done)) return;
      setPosts((prev) => prev.map((p) => (p.author_id === post.author_id ? { ...p, author_banned: nextBanned } : p)));
    });
  }

  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-surface">
            <th className="py-2 pl-3 pr-3">Author</th>
            <th className="py-2 pr-3">Scope</th>
            <th className="py-2 pr-3">Body</th>
            <th className="py-2 pr-3">Posted</th>
            <th className="py-2 pr-3" />
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr key={post.id} className="border-b border-border align-top last:border-0 hover:bg-surface">
              <td className="py-2 pl-3 pr-3">
                <Link
                  href={`/admin/community/posts?author_id=${post.author_id}`}
                  className="font-medium text-foreground hover:text-accent hover:underline"
                >
                  {post.author_name}
                </Link>
                <div className="text-xs text-muted">{post.author_email}</div>
                {post.author_banned && (
                  <span className="mt-1 inline-block rounded-full bg-red-500/10 px-2 py-0.5 text-xs text-red-600">
                    Banned
                  </span>
                )}
              </td>
              <td className="py-2 pr-3">
                <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                  {post.scope}
                </span>
                <div className="mt-1 max-w-[160px] truncate text-xs text-muted">{scopeTarget(post)}</div>
                {post.parent_id && <div className="mt-1 text-xs text-muted italic">reply</div>}
              </td>
              <td className="max-w-[320px] py-2 pr-3">
                <p className="line-clamp-3 whitespace-pre-wrap text-foreground">
                  {post.is_removed ? "[removed]" : post.body}
                </p>
                {post.is_removed && (
                  <span className="mt-1 inline-block rounded-full bg-red-500/10 px-2 py-0.5 text-xs text-red-600">
                    Removed{post.removed_reason ? `: ${post.removed_reason}` : ""}
                  </span>
                )}
                {post.is_pinned && (
                  <span className="ml-1 inline-block rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent">
                    Pinned
                  </span>
                )}
              </td>
              <td className="py-2 pr-3 text-xs text-muted">{formatPostDate(post.created_at)}</td>
              <td className="py-2 pr-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {!post.parent_id && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => togglePin(post)}
                      className="rounded-md border border-border px-2 py-1 hover:bg-background disabled:opacity-50"
                    >
                      {post.is_pinned ? "Unpin" : "Pin"}
                    </button>
                  )}
                  {!post.is_removed && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => removePost(post)}
                      className="rounded-md border border-red-300 px-2 py-1 text-red-600 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => toggleBan(post)}
                    className="rounded-md border border-border px-2 py-1 hover:bg-background disabled:opacity-50"
                  >
                    {post.author_banned ? "Unban author" : "Ban author"}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
