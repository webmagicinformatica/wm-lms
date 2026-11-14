import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { pageMetadata } from "@/lib/seo";
import { CommunityPost, Event, PopularTag } from "@/lib/types";
import { CommunityThread } from "@/components/community/community-thread";
import { UpcomingEventsPanel } from "@/components/events/upcoming-events-panel";
import { PopularTagsPanel } from "@/components/community/popular-tags-panel";
import { TopLearnersWidget } from "@/components/community/top-learners-widget";
import { CommunityGuidelinesCard } from "@/components/community/community-guidelines-card";
import { TagChips } from "@/components/ui/tag-chips";
import { ChevronRightIcon } from "@/components/ui/icons";
import { getSiteFeatures } from "@/lib/site-features";

function formatPostDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ postId: string }>;
}): Promise<Metadata> {
  const { postId } = await params;
  try {
    const post = await apiFetch<CommunityPost>(`/api/community/posts/${postId}`);
    return pageMetadata({
      title: post.title ?? "Community discussion",
      description: post.body,
      path: `/community/${postId}`,
    });
  } catch (err) {
    // Anonymous crawlers/social-unfurl bots 401 here (Community has no
    // anonymous-read path) -- fall back to generic metadata rather than
    // crashing generateMetadata itself.
    if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
      return pageMetadata({ title: "Community discussion", path: `/community/${postId}` });
    }
    throw err;
  }
}

export default async function CommunityPostPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = await params;
  const session = await getOptionalSession();

  let post: CommunityPost | null = null;
  try {
    post = await apiFetch<CommunityPost>(`/api/community/posts/${postId}`);
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    if (err.status === 404) notFound();
    if (err.status !== 401) throw err;
  }

  const live = (await getSiteFeatures()).live_training_enabled;
  const [events, tags] = await Promise.all([
    live ? apiFetch<Event[]>("/api/events") : Promise.resolve([] as Event[]),
    apiFetch<PopularTag[]>("/api/community/tags/popular?limit=12"),
  ]);

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-7xl px-6 py-10">
        <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <Link href="/community" className="hover:text-foreground">
            Community
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-foreground">{post?.title ?? "Discussion"}</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
          <div className="flex min-w-0 flex-col gap-4">
            {post === null ? (
              <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border bg-surface p-6 text-sm text-muted">
                <p>Log in to view this discussion.</p>
                <Link
                  href="/login"
                  className="self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  Log in
                </Link>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">{post.title}</h1>
                  <TagChips tags={post.tags} />
                  <span className="text-xs text-muted">
                    <span className="font-medium text-foreground">{post.author_name}</span>
                    {" · "}
                    {formatPostDate(post.created_at)}
                  </span>
                </div>

                <CommunityThread
                  posts={[post]}
                  scope="GLOBAL"
                  canModerate={session?.role === "ADMIN"}
                  hideComposer
                  postCardVariant="detail"
                />
              </>
            )}
          </div>

          <aside className="flex flex-col gap-4">
            <UpcomingEventsPanel events={events} />
            <PopularTagsPanel tags={tags} />
            <TopLearnersWidget />
            <CommunityGuidelinesCard />
          </aside>
        </div>
      </div>
    </main>
  );
}
