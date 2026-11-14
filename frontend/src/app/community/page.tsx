import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { pageMetadata } from "@/lib/seo";
import { Event, PopularTag } from "@/lib/types";
import { CommunityHero } from "@/components/community/community-hero";
import { DiscussionTabs } from "@/components/community/discussion-tabs";
import { CommunitySection } from "@/components/community/community-section";
import { UpcomingEventsPanel } from "@/components/events/upcoming-events-panel";
import { PopularTagsPanel } from "@/components/community/popular-tags-panel";
import { TopLearnersWidget } from "@/components/community/top-learners-widget";
import { CommunityGuidelinesCard } from "@/components/community/community-guidelines-card";
import { ExploreTopicsGrid } from "@/components/community/explore-topics-grid";
import { NewsletterBox } from "@/components/blog/newsletter-box";
import { getSiteFeatures } from "@/lib/site-features";

export const metadata: Metadata = pageMetadata({
  title: "Community",
  description:
    "Join the WebMagic Informatica community to discuss courses, share projects, and connect with fellow learners and instructors.",
  path: "/community",
});

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; q?: string }>;
}) {
  const { sort: sortParam, q } = await searchParams;
  const sort: "recent" | "popular" | "unanswered" =
    sortParam === "popular" || sortParam === "unanswered" ? sortParam : "recent";

  const live = (await getSiteFeatures()).live_training_enabled;
  const [session, events, tags] = await Promise.all([
    getOptionalSession(),
    live ? apiFetch<Event[]>("/api/events") : Promise.resolve([] as Event[]),
    apiFetch<PopularTag[]>("/api/community/tags/popular?limit=12"),
  ]);

  return (
    <main className="flex-1 bg-background">
      <CommunityHero sort={sort} q={q} />

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-6 py-10 lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <DiscussionTabs activeSort={sort} q={q} />

          {session === null ? (
            <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border bg-surface p-6 text-sm text-muted">
              <p>Log in to join the Community.</p>
              <Link
                href="/login"
                className="self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                Log in
              </Link>
            </div>
          ) : (
            <CommunitySection
              scope="GLOBAL"
              canModerate={session.role === "ADMIN"}
              title=""
              sort={sort}
              q={q}
            />
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <UpcomingEventsPanel events={events} />
          <PopularTagsPanel tags={tags} />
          <TopLearnersWidget />
          <CommunityGuidelinesCard />
        </aside>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 pb-16">
        <ExploreTopicsGrid tags={tags} />

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 p-8 text-center text-white sm:p-12">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl"
          />
          <h2 className="relative text-2xl font-bold tracking-tight sm:text-3xl">
            Be a part of something bigger.
          </h2>
          <p className="relative mx-auto mt-2 max-w-xl text-white/85">
            Network, collaborate, and grow with like-minded learners and industry experts.
          </p>
          <Link
            href="/signup"
            className="relative mt-5 inline-block rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-indigo-700 transition-colors hover:bg-white/90"
          >
            Join the Community
          </Link>
        </div>

        <NewsletterBox />
      </div>
    </main>
  );
}
