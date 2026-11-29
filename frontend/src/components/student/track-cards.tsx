import Link from "next/link";

import { KIND_META, plainText, type StudentTrack, type TrackApiKind, type TrackCourse } from "@/lib/student-tracks";
import { StartTrackButton } from "@/components/student/start-track-button";
import { CourseStack, CourseThumb, TrackCover } from "@/components/student/track-cover";
import { CheckCircleIcon, ChevronRightIcon } from "@/components/ui/icons";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
const CARD_SHELL =
  "group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm shadow-black/[0.03] transition-[border-color,box-shadow,transform] duration-300 hover:border-accent/50 hover:shadow-xl hover:shadow-black/[0.06] motion-safe:hover:-translate-y-0.5 dark:shadow-none dark:hover:shadow-black/40";

function Ring({ percent, className }: { percent: number; className: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, percent));
  return (
    <div className="relative h-16 w-16 shrink-0" role="img" aria-label={`${Math.round(pct)}% complete`}>
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-border" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          className={className}
        />
      </svg>
      <span aria-hidden className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-foreground">
        {Math.round(pct)}%
      </span>
    </div>
  );
}

export const KIND_STROKE = { learning_path: "stroke-sky-500", career_track: "stroke-violet-500", certification: "stroke-emerald-500" };

function stateLabel(c: TrackCourse) {
  if (c.state === "done") return "Completed";
  if (c.state === "in_progress") return `${Math.round(c.percent)}% done`;
  if (c.state === "enrolled") return "Enrolled, not started";
  return "Not started";
}

function courses(n: number) {
  return `${n} ${n === 1 ? "course" : "courses"}`;
}

/** A track the learner is on: cover, progress ring, every course as a step
 * with its image, and the next course to continue with. `wide` spans both
 * columns of a two-column grid on xl screens, with the cover on the left. */
export function FollowingTrackCard({ track, wide = false }: { track: StudentTrack; wide?: boolean }) {
  const meta = KIND_META[track.kind];
  const done = track.total_courses > 0 && track.completed_courses === track.total_courses;
  return (
    <article className={`${CARD_SHELL} ${wide ? "xl:col-span-2 xl:flex-row" : ""}`}>
      <Link
        href={track.url}
        tabIndex={-1}
        aria-hidden="true"
        className={`relative block aspect-[16/9] w-full shrink-0 sm:aspect-[21/9] ${
          wide ? "xl:aspect-auto xl:min-h-72 xl:w-2/5" : ""
        }`}
      >
        <TrackCover
          track={track}
          sizes={
            wide
              ? "(min-width: 1280px) 30vw, (min-width: 768px) 70vw, 100vw"
              : "(min-width: 1280px) 40vw, (min-width: 768px) 70vw, 100vw"
          }
          corner={courses(track.total_courses)}
        />
      </Link>

      <div className="relative flex min-w-0 flex-1 flex-col gap-4 p-5">
        <div
          className={`absolute -top-10 right-4 rounded-full bg-surface p-1 shadow-lg shadow-black/10 ring-1 ring-border ${
            wide ? "xl:top-4 xl:shadow-none" : ""
          }`}
        >
          <Ring percent={track.percent} className={KIND_STROKE[track.kind]} />
        </div>
        <div className="min-w-0 pr-20">
          <h3 className="text-lg font-semibold leading-snug text-foreground">
            <Link href={track.url} className={`rounded-sm hover:text-accent ${FOCUS}`}>
              {track.title}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm text-muted">
            {track.completed_courses} of {track.total_courses} courses completed
            {track.enrolled_courses > track.completed_courses &&
              ` · ${track.enrolled_courses - track.completed_courses} in progress`}
          </p>
        </div>

        <ol className={`relative flex flex-col gap-1 ${wide ? "xl:max-w-xl" : ""}`} aria-label={`Courses in ${track.title}`}>
          {track.courses.map((c, i) => (
            <li key={c.course_id} className="relative">
              {i < track.courses.length - 1 && (
                <span aria-hidden className="absolute left-[2.375rem] top-[2.875rem] h-4 w-px bg-border" />
              )}
              <Link
                href={`/courses/${c.slug}`}
                className={`flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-background ${FOCUS}`}
              >
                <CourseThumb course={c} index={i} className="h-10 w-16" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {c.stage && <span className="text-muted">{c.stage} · </span>}
                    {c.title}
                  </span>
                  <span className={`text-xs ${c.state === "done" ? "text-emerald-700 dark:text-emerald-400" : "text-muted"}`}>
                    {stateLabel(c)}
                  </span>
                </span>
                {c.state === "in_progress" && (
                  <span className="hidden h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-border sm:block" aria-hidden>
                    <span className={`block h-full rounded-full ${meta.bar}`} style={{ width: `${c.percent}%` }} />
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ol>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border pt-4">
          {done ? (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircleIcon className="h-4 w-4" /> Track complete. Well done!
            </p>
          ) : track.next_course ? (
            <Link
              href={`/courses/${track.next_course.slug}`}
              className={`inline-flex min-h-11 max-w-full items-center gap-1 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground shadow-sm shadow-accent/20 transition-colors hover:bg-accent-hover ${FOCUS}`}
            >
              <span className="truncate">
                {track.next_course.state === "not_enrolled" ? "Start next" : "Continue"}: {track.next_course.title}
              </span>
              <ChevronRightIcon className="h-4 w-4 shrink-0" />
            </Link>
          ) : null}
          <Link href={track.url} className={`inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-medium text-accent hover:text-accent-hover ${FOCUS}`}>
            View track <ChevronRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** A track the learner hasn't started: cover, what it is, why it's
 * suggested, their progress so far (if they take some of its courses) and
 * Start this track. */
export function RecommendedTrackCard({
  track,
  sizes = "(min-width: 1280px) 30vw, (min-width: 640px) 50vw, 100vw",
}: {
  track: StudentTrack;
  sizes?: string;
}) {
  const meta = KIND_META[track.kind];
  const apiKind: TrackApiKind = track.kind;
  return (
    <article className={CARD_SHELL}>
      <Link href={track.url} tabIndex={-1} aria-hidden="true" className="relative block aspect-[16/9] w-full shrink-0">
        <TrackCover
          track={track}
          compact
          sizes={sizes}
          corner={courses(track.total_courses)}
        />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="font-semibold leading-snug text-foreground">
          <Link href={track.url} className={`rounded-sm hover:text-accent ${FOCUS}`}>
            {track.title}
          </Link>
        </h3>
        {track.description && <p className="line-clamp-2 text-sm text-muted">{plainText(track.description)}</p>}
        {track.enrolled_courses > 0 ? (
          <div className="flex flex-col gap-1.5">
            <span className="h-1.5 overflow-hidden rounded-full bg-border" aria-hidden>
              <span className={`block h-full rounded-full ${meta.bar}`} style={{ width: `${track.percent}%` }} />
            </span>
            <span className="text-xs text-muted">
              {Math.round(track.percent)}% done through your courses · {track.completed_courses}/{track.total_courses} completed
            </span>
          </div>
        ) : null}
        <div className="flex items-center gap-3">
          <CourseStack courses={track.courses} />
          <span className="line-clamp-2 min-w-0 flex-1 text-xs text-muted">
            {track.courses.slice(0, 2).map((c) => c.title).join(", ")}
            {track.courses.length > 2 && ` +${track.courses.length - 2} more`}
          </span>
        </div>
        {track.reason && <p className="text-xs font-medium text-accent">{track.reason}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
          <StartTrackButton kind={apiKind} slug={track.slug} started={false} size="sm" />
          <Link href={track.url} className={`inline-flex min-h-9 items-center gap-1 rounded-sm text-sm font-medium text-accent hover:text-accent-hover ${FOCUS}`}>
            View track <ChevronRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
