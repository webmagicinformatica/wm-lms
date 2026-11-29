import type { Metadata } from "next";
import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { KIND_META, type StudentTracks, type TrackKind } from "@/lib/student-tracks";
import { HubTabs, LEARNING_TABS } from "@/components/student/hub-tabs";
import { FollowingTrackCard, RecommendedTrackCard } from "@/components/student/track-cards";
import { ChevronRightIcon } from "@/components/ui/icons";

export const metadata: Metadata = { title: "My paths & tracks", robots: { index: false } };

const KINDS: TrackKind[] = ["career_track", "learning_path", "certification"];
const EXPLORE_TEXT: Record<TrackKind, string> = {
  career_track: "Step-by-step routes to a job title, from beginner to hire-ready.",
  learning_path: "Guided routes through one technology, in the right order.",
  certification: "Prep plans for AWS, Azure, Google Cloud and other exams.",
};

export default async function MyTracksPage() {
  await requireRole("ADMIN", "STUDENT");
  const data = await apiFetch<StudentTracks>("/api/student/tracks");
  const following = data.following;
  const active = following.filter((t) => t.completed_courses < t.total_courses);
  const finished = following.filter((t) => t.completed_courses === t.total_courses);

  return (
    <main className="flex w-full flex-1 flex-col gap-8 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={LEARNING_TABS} label="My learning" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My paths &amp; tracks</h1>
        <p className="mt-1 text-sm text-muted">
          {following.length > 0
            ? `You're on ${following.length} ${following.length === 1 ? "track" : "tracks"}. Your progress counts every course you take in them.`
            : "Learning paths, career tracks and certification tracks put courses in the right order for a goal. Enrol in any course of a track and it appears here with your progress."}
        </p>
      </div>

      {active.length > 0 && (
        <section aria-labelledby="following-h" className="flex flex-col gap-4">
          <h2 id="following-h" className="text-lg font-semibold">Continue your tracks</h2>
          <div className="grid gap-4 xl:grid-cols-2">
            {active.map((t) => <FollowingTrackCard key={`${t.kind}-${t.slug}`} track={t} />)}
          </div>
        </section>
      )}

      {data.recommended.length > 0 && (
        <section aria-labelledby="rec-h" className="flex flex-col gap-4">
          <div>
            <h2 id="rec-h" className="text-lg font-semibold">Recommended for you</h2>
            <p className="text-sm text-muted">Chosen from what you&apos;re already learning.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.recommended.map((t) => <RecommendedTrackCard key={`${t.kind}-${t.slug}`} track={t} />)}
          </div>
        </section>
      )}

      {finished.length > 0 && (
        <section aria-labelledby="done-h" className="flex flex-col gap-4">
          <h2 id="done-h" className="text-lg font-semibold">Completed tracks</h2>
          <div className="grid gap-4 xl:grid-cols-2">
            {finished.map((t) => <FollowingTrackCard key={`${t.kind}-${t.slug}`} track={t} />)}
          </div>
        </section>
      )}

      <section aria-labelledby="explore-h" className="flex flex-col gap-4">
        <h2 id="explore-h" className="text-lg font-semibold">Explore all</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {KINDS.map((k) => (
            <Link
              key={k}
              href={KIND_META[k].href}
              className="group flex flex-col gap-1 rounded-2xl border border-border bg-surface p-5 hover:border-accent/60"
            >
              <span className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${KIND_META[k].badge}`}>
                {data.counts[k] ?? 0} available
              </span>
              <span className="mt-1 flex items-center gap-1 font-semibold text-foreground group-hover:text-accent">
                {KIND_META[k].plural} <ChevronRightIcon className="h-4 w-4" />
              </span>
              <span className="text-sm text-muted">{EXPLORE_TEXT[k]}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
