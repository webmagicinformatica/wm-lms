"use client";

import { useState } from "react";

import { CommunityPost, CommunityScope } from "@/lib/types";
import {
  createCommunityPostAction,
  pinCommunityPostAction,
  removeCommunityPostAction,
  reportCommunityPostAction,
  setCommunityUpvoteAction,
} from "@/components/community/actions";
import { PostComposer } from "@/components/community/post-composer";
import { PostCard } from "@/components/community/post-card";

function replaceInTree(posts: CommunityPost[], id: string, updated: CommunityPost): CommunityPost[] {
  return posts.map((post) => {
    if (post.id === id) return { ...updated, replies: post.replies };
    if (post.replies?.some((reply) => reply.id === id)) {
      return { ...post, replies: post.replies.map((reply) => (reply.id === id ? updated : reply)) };
    }
    return post;
  });
}

export function CommunityThread({
  posts: initialPosts,
  scope,
  courseId,
  classroomId,
  lessonId,
  canModerate,
  hideComposer = false,
  postCardVariant = "list",
}: {
  posts: CommunityPost[];
  scope: CommunityScope;
  courseId?: string;
  classroomId?: string;
  lessonId?: string;
  canModerate: boolean;
  hideComposer?: boolean;
  postCardVariant?: "list" | "detail";
}) {
  const [posts, setPosts] = useState(initialPosts);

  async function handleCreate(input: { body: string; title?: string; tag_names?: string[] }) {
    const post = await createCommunityPostAction({
      scope,
      course_id: courseId,
      classroom_id: classroomId,
      lesson_id: lessonId,
      title: input.title,
      tag_names: input.tag_names,
      body: input.body,
    });
    setPosts((prev) => [{ ...post, replies: [] }, ...prev]);
  }

  async function handleReply(parentId: string, body: string) {
    const reply = await createCommunityPostAction({
      scope,
      course_id: courseId,
      classroom_id: classroomId,
      lesson_id: lessonId,
      parent_id: parentId,
      body,
    });
    setPosts((prev) =>
      prev.map((post) =>
        post.id === parentId ? { ...post, replies: [...(post.replies ?? []), reply] } : post,
      ),
    );
  }

  async function handleUpvote(postId: string, upvoted: boolean) {
    const updated = await setCommunityUpvoteAction(postId, upvoted);
    setPosts((prev) => replaceInTree(prev, postId, updated));
  }

  async function handlePin(postId: string, pinned: boolean) {
    const updated = await pinCommunityPostAction(postId, pinned);
    setPosts((prev) =>
      [...replaceInTree(prev, postId, updated)].sort(
        (a, b) => Number(b.is_pinned) - Number(a.is_pinned),
      ),
    );
  }

  async function handleRemove(postId: string, reason: string | null) {
    const updated = await removeCommunityPostAction(postId, reason);
    setPosts((prev) => replaceInTree(prev, postId, updated));
  }

  async function handleReport(postId: string, reason: string) {
    await reportCommunityPostAction(postId, reason);
  }

  return (
    <div className="flex flex-col gap-4">
      {!hideComposer && <PostComposer onSubmit={handleCreate} requireTitle={scope === "GLOBAL"} />}
      {posts.length === 0 ? (
        <p className="text-sm text-muted">No posts yet — start the conversation.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              canModerate={canModerate}
              onReply={handleReply}
              onUpvote={handleUpvote}
              onPin={handlePin}
              onRemove={handleRemove}
              onReport={handleReport}
              variant={postCardVariant}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
