import Link from "next/link";

import { StartTrackButton } from "@/components/student/start-track-button";
import { CourseStack, CourseThumb, TrackCover } from "@/components/student/track-cover";
import { ChevronRightIcon, RouteIcon } from "@/components/ui/icons";
import { KIND_META, plainText, type StudentTrack, type StudentTracks } from "@/lib/student-tracks";

import { CARD, FOCUS, ProgressBar, SectionHeader, plural } from "./ui";

type Slot = "following" | "touched" | "recommended";

const EYEBROW: Record<Exclude<Slot, "following">, string> = {
  touched: "Suggested · you've started its courses",
  recommended: "Suggested for you",
};

/** One track on the dashboard. Every variant shares the same header and the
 * same footer row, so two cards side by side line up. */
function TrackProgressCard({ track, slot, showEyebrow }: { track: StudentTrack; slot: Slot; showEyebrow: boolean }) {
  const meta = KIND_META[track.kind];
  const done = track.total_courses > 0 && track.completed_courses === track.total_courses;
  const next = track.next_course;
  const hasProgress = slot !== "recommended" || track.enrolled_courses > 0;
  const rowClass = `group/row flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2 transition-colors hover:border-accent/70 ${FOCUS}`;
  return (
    <article
      className={`${CARD} group relative flex min-w-0 flex-col overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-accent/50 hover:shadow-lg`}
    >
      <Link href={track.url} tabIndex={-1} aria-hidden="true" className="relative block aspect-[2/1] w-full shrink-0 md:aspect-[3/1]">
        <TrackCover track={track} compact sizes="(min-width: 768px) 30vw, 100vw" corner={plural(track.total_courses, "course")} />
      </Link>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            {slot !== "following" && showEyebrow && (
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">{EYEBROW[slot]}</span>
            )}
            <h3 className="text-base font-semibold leading-snug text-foreground">
              <Link href={track.url} className={`rounded-sm hover:underline ${FOCUS}`}>
                {track.title}
              </Link>
            </h3>
          </div>
          {hasProgress ? (
            <span className="shrink-0 text-2xl font-bold tabular-nums tracking-tight text-foreground">
              {Math.round(track.percent)}%
            </span>
          ) : (
            <CourseStack courses={track.courses} max={3} />
          )}
        </div>
        {hasProgress ? (
          <div className="flex flex-col gap-1.5">
            <ProgressBar percent={track.percent} label={`${track.title} progress`} barClass={meta.bar} className="h-2" />
            <span className="text-xs text-muted">
              {track.completed_courses} of {track.total_courses} courses completed
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {track.description && (
              <p className="line-clamp-2 text-sm text-muted">{plainText(track.description)}</p>
            )}
            {track.reason && <p className="text-xs font-medium text-accent">{track.reason}</p>}
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-2">
          {done ? (
            <p className="flex min-h-11 flex-1 items-center text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              Track complete. Well done!
            </p>
          ) : next && hasProgress ? (
            <Link href={`/courses/${next.slug}`} className={rowClass}>
              <CourseThumb course={next} className="h-9 w-14" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {next.state === "not_enrolled" ? "Start next" : "Continue"}
                </span>
                <span className="truncate text-sm font-medium text-foreground">{next.title}</span>
              </span>
              <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-hover/row:translate-x-0.5" />
            </Link>
          ) : (
            <Link href={track.url} className={rowClass}>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">View track</span>
              <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-hover/row:translate-x-0.5" />
            </Link>
          )}
          {slot !== "following" && (
            <StartTrackButton kind={track.kind} slug={track.slug} started={false} size="sm" showLeave={false} />
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Two track slots, filled in order: tracks the learner started, tracks they
 * are part-way through via their courses (not started), then recommendations.
 */
export function TracksSection({ tracks }: { tracks: StudentTracks }) {
  const picks: { track: StudentTrack; slot: Slot }[] = [
    ...tracks.following.map((track) => ({ track, slot: "following" as const })),
    ...tracks.touched.map((track) => ({ track, slot: "touched" as const })),
    ...tracks.recommended.map((track) => ({ track, slot: "recommended" as const })),
  ].slice(0, 2);
  if (picks.length === 0) return null;
  const following = tracks.following.length;
  const more = following - picks.filter((p) => p.slot === "following").length;
  // Touched tracks are always labelled (they look like the learner's own);
  // recommendations only when they sit beside one that isn't a suggestion.
  const mixed = picks.some((p) => p.slot !== "recommended");
  return (
    <section aria-labelledby="tracks-heading" className="flex flex-col gap-3">
      <SectionHeader
        id="tracks-heading"
        title={following ? "Your tracks" : "Tracks for you"}
        subtitle={following ? undefined : "Start a track for a step-by-step route to a job-ready skill set."}
        href={following || tracks.touched.length ? "/student/my-courses/tracks" : "/career-tracks"}
        linkLabel={following ? (more > 0 ? `All tracks (+${more})` : "Paths & tracks") : tracks.touched.length ? "Paths & tracks" : "Explore tracks"}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {picks.map(({ track, slot }) => (
          <TrackProgressCard key={`${track.kind}-${track.slug}`} track={track} slot={slot} showEyebrow={slot === "touched" || mixed} />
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
