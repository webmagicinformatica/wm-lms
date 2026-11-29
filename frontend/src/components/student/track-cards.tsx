import Link from "next/link";

import { KIND_META, type StudentTrack, type TrackApiKind, type TrackCourse } from "@/lib/student-tracks";
import { StartTrackButton } from "@/components/student/start-track-button";
import { CheckCircleIcon, ChevronRightIcon } from "@/components/ui/icons";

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
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-foreground">
        {Math.round(pct)}%
      </span>
    </div>
  );
}

const STROKE = { learning_path: "stroke-sky-500", career_track: "stroke-violet-500", certification: "stroke-emerald-500" };

function StepDot({ course, index }: { course: TrackCourse; index: number }) {
  if (course.state === "done") {
    return <CheckCircleIcon className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />;
  }
  const active = course.state === "in_progress" || course.state === "enrolled";
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        active ? "bg-accent text-accent-foreground" : "border border-border text-muted"
      }`}
    >
      {index + 1}
    </span>
  );
}

function stateLabel(c: TrackCourse) {
  if (c.state === "done") return "Completed";
  if (c.state === "in_progress") return `${Math.round(c.percent)}% done`;
  if (c.state === "enrolled") return "Enrolled, not started";
  return "Not started";
}

/** A track the learner is on: progress ring, every course as a step, and
 * the next course to continue with. */
export function FollowingTrackCard({ track }: { track: StudentTrack }) {
  const meta = KIND_META[track.kind];
  const done = track.completed_courses === track.total_courses;
  return (
    <article className={`flex flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-gradient-to-br ${meta.glow} via-surface to-surface p-5`}>
      <div className="flex items-start gap-4">
        <Ring percent={track.percent} className={STROKE[track.kind]} />
        <div className="min-w-0 flex-1">
          <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${meta.badge}`}>
            {meta.label}
          </span>
          <h3 className="mt-1 text-lg font-semibold leading-snug text-foreground">
            <Link href={track.url} className="hover:text-accent">{track.title}</Link>
          </h3>
          <p className="text-sm text-muted">
            {track.completed_courses} of {track.total_courses} courses completed
            {track.enrolled_courses > track.completed_courses &&
              ` · ${track.enrolled_courses - track.completed_courses} in progress`}
          </p>
        </div>
      </div>

      <ol className="flex flex-col gap-2">
        {track.courses.map((c, i) => (
          <li key={c.course_id} className="flex items-center gap-3">
            <StepDot course={c} index={i} />
            <Link href={`/courses/${c.slug}`} className="min-w-0 flex-1 rounded-lg px-2 py-1 hover:bg-background">
              <span className="block truncate text-sm font-medium text-foreground">
                {c.stage && <span className="text-muted">{c.stage} · </span>}
                {c.title}
              </span>
              <span className="text-xs text-muted">{stateLabel(c)}</span>
            </Link>
            {c.state === "in_progress" && (
              <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-border sm:block" aria-hidden>
                <span className={`block h-full ${meta.bar}`} style={{ width: `${c.percent}%` }} />
              </span>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-border pt-4">
        {done ? (
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Track complete. Well done!</p>
        ) : track.next_course ? (
          <Link
            href={`/courses/${track.next_course.slug}`}
            className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            {track.next_course.state === "not_enrolled" ? "Start next" : "Continue"}: {track.next_course.title}
            <ChevronRightIcon className="h-4 w-4" />
          </Link>
        ) : null}
        <Link href={track.url} className="text-sm font-medium text-accent hover:text-accent-hover">
          View track
        </Link>
      </div>
    </article>
  );
}

/** A track the learner hasn't started: what it is, why it's suggested,
 * their progress so far (if they take some of its courses) and Start track. */
export function RecommendedTrackCard({ track }: { track: StudentTrack }) {
  const meta = KIND_META[track.kind];
  const apiKind: TrackApiKind = track.kind;
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-accent/60">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${meta.badge}`}>{meta.label}</span>
        <span className="text-xs text-muted">{track.total_courses} {track.total_courses === 1 ? "course" : "courses"}</span>
      </div>
      <h3 className="font-semibold leading-snug text-foreground">
        <Link href={track.url} className="hover:text-accent">{track.title}</Link>
      </h3>
      {track.description && <p className="line-clamp-2 text-sm text-muted">{track.description.replace(/<[^>]+>/g, " ")}</p>}
      {track.enrolled_courses > 0 ? (
        <div className="flex flex-col gap-1">
          <span className="h-1.5 overflow-hidden rounded-full bg-border" aria-hidden>
            <span className={`block h-full ${meta.bar}`} style={{ width: `${track.percent}%` }} />
          </span>
          <span className="text-xs text-muted">
            {Math.round(track.percent)}% done through your courses · {track.completed_courses}/{track.total_courses} completed
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {track.courses.slice(0, 4).map((c) => (
            <span key={c.course_id} className="rounded-full bg-background px-2 py-0.5 text-xs text-foreground">{c.title}</span>
          ))}
          {track.courses.length > 4 && <span className="text-xs text-muted">+{track.courses.length - 4} more</span>}
        </div>
      )}
      {track.reason && <p className="text-xs font-medium text-accent">{track.reason}</p>}
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
        <StartTrackButton kind={apiKind} slug={track.slug} started={false} size="sm" />
        <Link href={track.url} className="text-sm font-medium text-accent hover:text-accent-hover">View track</Link>
      </div>
    </article>
  );
}
