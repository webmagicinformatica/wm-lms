"use client";

import Link from "next/link";
import { useState } from "react";

import { CommunityPost } from "@/lib/types";
import { PostComposer } from "@/components/community/post-composer";
import { ReportDialog } from "@/components/community/report-dialog";
import { TagChips } from "@/components/ui/tag-chips";
import { ChatIcon } from "@/components/ui/icons";

/**
 * Pins locale + timeZone explicitly -- this is a client component, so it's
 * server-rendered for the initial paint and then hydrated. `toLocaleString()`
 * with no arguments falls back to the runtime's default locale/timezone,
 * which differs between the Node server and the browser and throws a
 * hydration mismatch (React error #418). Pinning both makes server and
 * client compute the identical string.
 */
function formatPostDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

export function PostCard({
  post,
  canModerate,
  onReply,
  onUpvote,
  onPin,
  onRemove,
  onReport,
  variant = "list",
}: {
  post: CommunityPost;
  canModerate: boolean;
  onReply: (parentId: string, body: string) => Promise<void>;
  onUpvote: (postId: string, upvoted: boolean) => Promise<void>;
  onPin: (postId: string, pinned: boolean) => Promise<void>;
  onRemove: (postId: string, reason: string | null) => Promise<void>;
  onReport: (postId: string, reason: string) => Promise<void>;
  variant?: "list" | "detail";
}) {
  const [replying, setReplying] = useState(false);
  const [reporting, setReporting] = useState(false);
  const isReply = post.parent_id !== null;
  const replyCount = post.replies?.length ?? 0;

  return (
    <li
      className={`flex flex-col gap-2 rounded-lg border p-3 ${
        post.is_pinned ? "border-accent/40 bg-accent/5" : "border-border bg-surface"
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <span>
          <span className="font-medium text-foreground">{post.author_name}</span>
          {" · "}
          <span className="uppercase">{post.author_role}</span>
          {post.is_pinned && (
            <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 font-medium text-accent">Pinned</span>
          )}
        </span>
        <span>{formatPostDate(post.created_at)}</span>
      </div>

      {!isReply && variant === "list" && post.title && (
        <div className="flex flex-col gap-1.5">
          <Link href={`/community/${post.id}`} className="text-base font-semibold text-foreground hover:text-accent">
            {post.title}
          </Link>
          <TagChips tags={post.tags} />
        </div>
      )}

      {post.is_removed ? (
        <p className="text-sm italic text-muted">
          [removed]{canModerate && post.removed_reason ? ` — ${post.removed_reason}` : ""}
        </p>
      ) : (
        <p className="whitespace-pre-wrap text-sm text-foreground">{post.body}</p>
      )}

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <button
          type="button"
          onClick={() => onUpvote(post.id, !post.my_upvoted)}
          disabled={post.is_removed}
          className={`font-medium transition-colors disabled:opacity-40 ${
            post.my_upvoted ? "text-accent" : "text-muted hover:text-foreground"
          }`}
        >
          ▲ {post.upvote_count}
        </button>
        {!isReply && (
          <span className="flex items-center gap-1 text-muted">
            <ChatIcon className="h-3.5 w-3.5" />
            {replyCount}
          </span>
        )}
        {!isReply && !post.is_removed && (
          <button
            type="button"
            onClick={() => setReplying((v) => !v)}
            className="text-muted transition-colors hover:text-foreground"
          >
            Reply
          </button>
        )}
        {!post.is_removed && (
          <button
            type="button"
            onClick={() => setReporting((v) => !v)}
            className="text-muted transition-colors hover:text-foreground"
          >
            Report
          </button>
        )}
        {canModerate && !isReply && (
          <button
            type="button"
            onClick={() => onPin(post.id, !post.is_pinned)}
            className="text-muted transition-colors hover:text-foreground"
          >
            {post.is_pinned ? "Unpin" : "Pin"}
          </button>
        )}
        {canModerate && !post.is_removed && (
          <button
            type="button"
            onClick={() => onRemove(post.id, null)}
            className="text-red-600 transition-colors hover:text-red-700"
          >
            Remove
          </button>
        )}
      </div>

      {replying && (
        <PostComposer
          autoFocus
          placeholder="Write a reply..."
          onSubmit={async ({ body }) => {
            await onReply(post.id, body);
            setReplying(false);
          }}
          onCancel={() => setReplying(false)}
        />
      )}

      {reporting && (
        <ReportDialog
          onSubmit={async (reason) => {
            await onReport(post.id, reason);
            setReporting(false);
          }}
          onCancel={() => setReporting(false)}
        />
      )}

      {!isReply && post.replies && post.replies.length > 0 && (
        <ul className="ml-4 flex flex-col gap-2 border-l border-border pl-3">
          {post.replies.map((reply) => (
            <PostCard
              key={reply.id}
              post={reply}
              canModerate={canModerate}
              onReply={onReply}
              onUpvote={onUpvote}
              onPin={onPin}
              onRemove={onRemove}
              onReport={onReport}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
