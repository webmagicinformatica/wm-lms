import Link from "next/link";

import { RecommendedTrackCard } from "@/components/student/track-cards";
import { ChevronRightIcon, RouteIcon } from "@/components/ui/icons";
import { KIND_META, type StudentTrack, type StudentTracks } from "@/lib/student-tracks";

import { CARD, FOCUS, ProgressBar, SectionHeader } from "./ui";

function TrackProgressCard({ track }: { track: StudentTrack }) {
  const meta = KIND_META[track.kind];
  const done = track.total_courses > 0 && track.completed_courses === track.total_courses;
  const next = track.next_course;
  return (
    <article className={`${CARD} relative flex min-w-0 flex-col gap-4 overflow-hidden bg-gradient-to-br ${meta.glow} via-surface to-surface p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${meta.badge}`}>
            {meta.label}
          </span>
          <h3 className="text-base font-semibold leading-snug text-foreground">
            <Link href={track.url} className={`rounded-sm hover:underline ${FOCUS}`}>
              {track.title}
            </Link>
          </h3>
        </div>
        <span className="shrink-0 text-2xl font-bold tabular-nums tracking-tight text-foreground">
          {Math.round(track.percent)}%
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <ProgressBar percent={track.percent} label={`${track.title} progress`} barClass={meta.bar} className="h-2" />
        <span className="text-xs text-muted">
          {track.completed_courses} of {track.total_courses} courses completed
        </span>
      </div>
      <div className="mt-auto">
        {done ? (
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Track complete. Well done!</p>
        ) : next ? (
          <Link
            href={`/courses/${next.slug}`}
            className={`group flex min-h-11 items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2 transition-colors hover:border-accent/70 ${FOCUS}`}
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                {next.state === "not_enrolled" ? "Start next" : "Continue"}
              </span>
              <span className="truncate text-sm font-medium text-foreground">{next.title}</span>
            </span>
            <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
          </Link>
        ) : null}
      </div>
    </article>
  );
}

/** Top 2 tracks the learner follows, or recommended ones when they follow none. */
export function TracksSection({ tracks }: { tracks: StudentTracks }) {
  const following = tracks.following.slice(0, 2);
  // Fill the row: with one followed track, suggest one more beside it.
  const recommended = tracks.recommended.slice(0, 2 - following.length);
  if (following.length === 0 && recommended.length === 0) return null;
  const more = tracks.following.length - following.length;
  return (
    <section aria-labelledby="tracks-heading" className="flex flex-col gap-3">
      <SectionHeader
        id="tracks-heading"
        title={following.length ? "Your tracks" : "Recommended tracks"}
        subtitle={following.length ? undefined : "Follow a track for a step-by-step route to a job-ready skill set."}
        href={following.length ? "/student/my-courses/tracks" : "/career-tracks"}
        linkLabel={following.length ? (more > 0 ? `All tracks (+${more})` : "Paths & tracks") : "Explore tracks"}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {following.map((t) => (
          <TrackProgressCard key={`${t.kind}-${t.slug}`} track={t} />
        ))}
        {recommended.map((t) => (
          <RecommendedTrackCard key={`${t.kind}-${t.slug}`} track={t} />
        ))}
      </div>
    </section>
  );
}

/** Shown when tracks couldn't be loaded, so the section isn't silently missing. */
export function TracksFallback() {
  return (
    <Link href="/student/my-courses/tracks" className={`${CARD} flex items-center gap-3 p-4 text-sm text-muted hover:text-foreground ${FOCUS}`}>
      <RouteIcon className="h-4 w-4 shrink-0" />
      Your paths and tracks
      <ChevronRightIcon className="ml-auto h-4 w-4" />
    </Link>
  );
}
