import type { Metadata } from "next";
import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { KIND_META, type StudentTrack, type StudentTracks, type TrackKind } from "@/lib/student-tracks";
import { HubTabs, LEARNING_TABS } from "@/components/student/hub-tabs";
import { FollowingTrackCard, RecommendedTrackCard } from "@/components/student/track-cards";
import { KIND_ICON, TrackCover } from "@/components/student/track-cover";
import { ChevronRightIcon } from "@/components/ui/icons";

export const metadata: Metadata = { title: "My paths & tracks", robots: { index: false } };

const KINDS: TrackKind[] = ["career_track", "learning_path", "certification"];
const EXPLORE_TEXT: Record<TrackKind, string> = {
  career_track: "Step-by-step routes to a job title, from beginner to hire-ready.",
  learning_path: "Guided routes through one technology, in the right order.",
  certification: "Prep plans for AWS, Azure, Google Cloud and other exams.",
};
const EXPLORE_TILE: Record<TrackKind, string> = {
  career_track: "from-violet-600 to-fuchsia-500",
  learning_path: "from-sky-500 to-indigo-600",
  certification: "from-emerald-500 to-teal-600",
};

function SectionTitle({ id, title, count, subtitle }: { id: string; title: string; count?: number; subtitle?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <h2 id={id} className="text-lg font-semibold tracking-tight text-foreground">
        {title}
        {count !== undefined && <span className="ml-1.5 text-sm font-normal text-muted">({count})</span>}
      </h2>
      {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
    </div>
  );
}

const trackKey = (t: StudentTrack) => `${t.kind}-${t.slug}`;
const hasImage = (t: StudentTrack) => Boolean(t.thumbnail_url) || t.courses.some((c) => c.thumbnail_url);

/** Up to three tracks for the hero: ones with images first, and ones not
 * already in the first row of cards below, so the hero doesn't repeat it. */
function pickHeroTracks(candidates: StudentTrack[], firstRow: StudentTrack[]) {
  const seen = new Set<string>();
  const unique = candidates.filter((t) => !seen.has(trackKey(t)) && seen.add(trackKey(t)));
  const below = new Set(firstRow.map(trackKey));
  const rank = (t: StudentTrack) => (below.has(trackKey(t)) ? 2 : 0) + (hasImage(t) ? 0 : 1);
  return unique
    .map((t, i) => ({ t, i }))
    .sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i)
    .slice(0, 3)
    .map(({ t }) => t);
}

/** Three overlapping track covers for the hero (wide screens only). Only the
 * front cover keeps its badge; the two behind are plain images. */
function HeroCovers({ tracks }: { tracks: StudentTrack[] }) {
  if (tracks.length === 0) return null;
  const place = [
    "right-6 top-8 z-30 rotate-[4deg]",
    "right-36 top-20 z-20 -rotate-[6deg]",
    "right-[13rem] top-7 z-10 rotate-[-12deg] opacity-80",
  ];
  return (
    <div aria-hidden="true" className="pointer-events-none relative hidden w-[28rem] shrink-0 xl:block">
      {tracks.map((t, i) => (
        <div
          key={trackKey(t)}
          className={`absolute aspect-[16/10] w-52 overflow-hidden rounded-xl border border-white/20 shadow-2xl shadow-black/40 ${place[i]}`}
        >
          <TrackCover track={t} compact bare={i > 0} sizes="208px" />
        </div>
      ))}
    </div>
  );
}

/** Three columns on wide screens, or two when there are only one or two
 * cards, so a short section doesn't leave an empty column. */
function RecommendedGrid({ tracks }: { tracks: StudentTrack[] }) {
  const few = tracks.length <= 2;
  return (
    <div className={`grid gap-5 sm:grid-cols-2 ${few ? "" : "xl:grid-cols-3"}`}>
      {tracks.map((t) => (
        <RecommendedTrackCard
          key={trackKey(t)}
          track={t}
          sizes={few ? "(min-width: 640px) 45vw, 100vw" : "(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw"}
        />
      ))}
    </div>
  );
}

export default async function MyTracksPage() {
  await requireRole("ADMIN", "STUDENT");
  const data = await apiFetch<StudentTracks>("/api/student/tracks");
  const following = data.following;
  const active = following.filter((t) => t.completed_courses < t.total_courses);
  const finished = following.filter((t) => t.completed_courses === t.total_courses);
  const coursesDone = following.reduce((n, t) => n + t.completed_courses, 0);
  const coursesTotal = following.reduce((n, t) => n + t.total_courses, 0);
  const overall = coursesTotal ? Math.round((coursesDone / coursesTotal) * 100) : 0;
  // The first row of cards on the page (xl shows 2 started tracks or 3 others).
  const firstRow = active.length ? active.slice(0, 2) : (data.touched.length ? data.touched : data.recommended).slice(0, 3);
  const heroTracks = pickHeroTracks([...active, ...data.touched, ...data.recommended, ...finished], firstRow);
  const available = KINDS.reduce((n, k) => n + (data.counts[k] ?? 0), 0);
  const picked = data.touched.length + data.recommended.length;
  const myCoursesInTracks = new Set(
    data.touched.flatMap((t) => t.courses.filter((c) => c.state !== "not_enrolled").map((c) => c.course_id)),
  ).size;

  const stats: { value: string | number; label: string }[] = following.length
    ? [
        { value: following.length, label: following.length === 1 ? "track started" : "tracks started" },
        { value: `${coursesDone}/${coursesTotal}`, label: "courses done" },
        { value: `${overall}%`, label: "overall progress" },
      ]
    : [{ value: available, label: available === 1 ? "track to choose from" : "tracks to choose from" }];
  if (!following.length && picked > 0 && picked < available) {
    stats.push({ value: picked, label: "picked for you" });
  }
  if (!following.length && myCoursesInTracks > 0) {
    stats.push({
      value: myCoursesInTracks,
      label: myCoursesInTracks === 1 ? "course already counts" : "courses already count",
    });
  }
  const statCols = ["grid-cols-1", "grid-cols-2", "grid-cols-3"][stats.length - 1];

  return (
    <main className="flex w-full flex-1 flex-col gap-10 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={LEARNING_TABS} label="My learning" />

      <header className="relative -mt-4 overflow-hidden rounded-3xl bg-slate-900 text-white ring-1 ring-white/10">
        <div aria-hidden className="absolute -left-24 -top-32 h-80 w-80 rounded-full bg-violet-600/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-40 left-1/3 h-80 w-96 rounded-full bg-sky-500/25 blur-3xl" />
        <div aria-hidden className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative flex items-stretch">
          <div className="flex min-w-0 flex-1 flex-col gap-5 px-5 py-7 sm:px-8 sm:py-9">
            <div className="flex max-w-xl flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-300">My learning</span>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My paths &amp; tracks</h1>
              <p className="text-sm leading-relaxed text-slate-300">
                Learning paths, career tracks and certification tracks put courses in the right order for a goal. A track
                becomes yours when you press <strong className="text-white">Start this track</strong>.
              </p>
            </div>
            <dl className={`grid ${statCols} gap-4 sm:flex sm:flex-wrap sm:gap-x-8 sm:gap-y-3`}>
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="text-xs text-slate-400">{s.label}</dt>
                  <dd className="text-xl font-bold tabular-nums tracking-tight sm:text-2xl">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <HeroCovers tracks={heroTracks} />
        </div>
      </header>

      <section aria-labelledby="mine-h" className="flex flex-col gap-4">
        <SectionTitle id="mine-h" title="Your tracks" count={following.length} />
        {active.length > 0 ? (
          <div className="grid gap-5 xl:grid-cols-2">
            {active.map((t) => (
              <FollowingTrackCard key={trackKey(t)} track={t} wide={active.length === 1} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-6 text-sm text-muted">
            {finished.length > 0
              ? "You've completed every track you started. Pick a new one below."
              : "You haven't started a track yet. Start one below and it will appear here with your progress and the next course to take."}
          </div>
        )}
      </section>

      {data.touched.length > 0 && (
        <section aria-labelledby="touched-h" className="flex flex-col gap-4">
          <SectionTitle
            id="touched-h"
            title="You're already part-way into these"
            subtitle="You take some of their courses, so you have a head start. Start one to follow it here."
          />
          <RecommendedGrid tracks={data.touched} />
        </section>
      )}

      {data.recommended.length > 0 && (
        <section aria-labelledby="rec-h" className="flex flex-col gap-4">
          <SectionTitle id="rec-h" title="Recommended for you" subtitle="New tracks chosen from what you're learning." />
          <RecommendedGrid tracks={data.recommended} />
        </section>
      )}

      {finished.length > 0 && (
        <section aria-labelledby="done-h" className="flex flex-col gap-4">
          <SectionTitle id="done-h" title="Completed tracks" count={finished.length} />
          <div className="grid gap-5 xl:grid-cols-2">
            {finished.map((t) => (
              <FollowingTrackCard key={trackKey(t)} track={t} wide={finished.length === 1} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="explore-h" className="flex flex-col gap-4">
        <SectionTitle id="explore-h" title="Explore all" />
        <div className="grid gap-4 sm:grid-cols-3">
          {KINDS.map((k) => {
            const Icon = KIND_ICON[k];
            return (
              <Link
                key={k}
                href={KIND_META[k].href}
                className="group relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-sm shadow-black/[0.03] transition-[border-color,box-shadow] hover:border-accent/50 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground dark:shadow-none"
              >
                <div aria-hidden className={`absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${EXPLORE_TILE[k]} opacity-10 blur-xl transition-opacity group-hover:opacity-25`} />
                <div className="flex items-center justify-between gap-2">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ${EXPLORE_TILE[k]}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${KIND_META[k].badge}`}>
                    {data.counts[k] ?? 0} available
                  </span>
                </div>
                <span className="flex items-center gap-1 font-semibold text-foreground">
                  {KIND_META[k].plural}
                  <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="text-sm text-muted">{EXPLORE_TEXT[k]}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
