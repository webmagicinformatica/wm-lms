import Link from "next/link";

import { apiFetch, ApiError } from "@/lib/api-client";
import { CommunityPost, CommunityScope } from "@/lib/types";
import { CommunityThread } from "@/components/community/community-thread";
import { ChatIcon } from "@/components/ui/icons";

/**
 * Drops a Community discussion thread into a course/classroom/lesson page
 * (or the standalone global feed). Every community route requires real
 * auth, so this branches on 401 (not logged in) vs 403 (logged in but not
 * enrolled) rather than trusting a session flag computed elsewhere --
 * same ApiError-status branching pattern as the lesson content fetch in
 * app/courses/[slug]/lessons/[lessonId]/page.tsx.
 */
export async function CommunitySection({
  scope,
  courseId,
  classroomId,
  lessonId,
  canModerate,
  title = "Community",
}: {
  scope: CommunityScope;
  courseId?: string;
  classroomId?: string;
  lessonId?: string;
  canModerate: boolean;
  title?: string;
}) {
  const params = new URLSearchParams({ scope });
  if (courseId) params.set("course_id", courseId);
  if (classroomId) params.set("classroom_id", classroomId);
  if (lessonId) params.set("lesson_id", lessonId);

  let posts: CommunityPost[] | null = null;
  let deniedStatus: 401 | 403 | null = null;
  try {
    posts = await apiFetch<CommunityPost[]>(`/api/community/posts?${params.toString()}`);
  } catch (err) {
    if (!(err instanceof ApiError) || (err.status !== 401 && err.status !== 403)) throw err;
    deniedStatus = err.status;
  }

  return (
    <section className="flex flex-col gap-3">
      {title && (
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <ChatIcon className="h-4 w-4 text-accent" />
          {title}
        </h2>
      )}
      {deniedStatus === 401 && (
        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border bg-surface p-4 text-sm text-muted">
          <p>Log in to join the discussion.</p>
          <Link
            href="/login"
            className="self-start rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            Log in
          </Link>
        </div>
      )}
      {deniedStatus === 403 && (
        <div className="rounded-lg border border-dashed border-border bg-surface p-4 text-sm text-muted">
          Enrollment is required to join this discussion.
        </div>
      )}
      {posts && (
        <CommunityThread
          posts={posts}
          scope={scope}
          courseId={courseId}
          classroomId={classroomId}
          lessonId={lessonId}
          canModerate={canModerate}
        />
      )}
    </section>
  );
}
