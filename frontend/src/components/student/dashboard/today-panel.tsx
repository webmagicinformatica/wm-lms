import Link from "next/link";

import { CheckCircleIcon, StarIcon } from "@/components/ui/icons";
import type { ActivityDay, StudentDashboardActivity } from "@/lib/types";

import { CARD, FOCUS, plural } from "./ui";

function dayLabel(day: ActivityDay) {
  // Dates are plain calendar days (YYYY-MM-DD); read them as UTC so the
  // server's own zone can't shift them by a day.
  const date = new Date(`${day.date}T00:00:00Z`);
  return {
    short: date.toLocaleDateString("en-US", { weekday: "narrow", timeZone: "UTC" }),
    num: date.getUTCDate(),
    long: date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }),
  };
}

function FlameIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3c.5 3.5 4.5 5.5 4.5 10a4.5 4.5 0 0 1-9 0c0-2 1-3.5 2-4.5.3 1.5 1 2.5 2 3 0-3 .5-5.5.5-8.5Z" />
    </svg>
  );
}

function WeekDots({ activity, isNewLearner }: { activity: StudentDashboardActivity; isNewLearner: boolean }) {
  return (
    <ol aria-label="Lessons completed each day this week" className="grid grid-cols-7 gap-1.5">
      {activity.week.map((day) => {
        const { short, long, num } = dayLabel(day);
        const done = day.lessons_completed > 0;
        const isToday = day.date === activity.today;
        const future = day.date > activity.today;
        // A brand-new account has no past to have missed: draw earlier days
        // like upcoming ones instead of a row of misses.
        const blank = future || (isNewLearner && !isToday && !done);
        return (
          <li key={day.date} className="flex flex-col items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`flex aspect-square w-full max-w-8 items-center justify-center rounded-full text-[11px] font-semibold ${
                done
                  ? "bg-accent text-accent-foreground"
                  : blank
                    ? "border border-dashed border-border text-muted"
                    : "bg-background text-muted ring-1 ring-border"
              } ${isToday ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface" : ""}`}
            >
              {done ? <CheckCircleIcon className="h-4 w-4" /> : num}
            </span>
            <span aria-hidden="true" className={`text-[11px] ${isToday ? "font-semibold text-foreground" : "text-muted"}`}>
              {isToday ? "Today" : short}
            </span>
            <span className="sr-only">
              {long}
              {isToday ? " (today)" : ""}: {future ? "upcoming" : blank ? "no lessons" : plural(day.lessons_completed, "lesson")}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-xl bg-background/70 px-3 py-2.5 ring-1 ring-border/60">
      <span className="truncate text-[11px] font-medium uppercase tracking-wide text-muted">{label}</span>
      <strong className="text-lg font-bold tabular-nums leading-tight text-foreground">{value}</strong>
      {hint && <span className="truncate text-xs text-muted">{hint}</span>}
    </div>
  );
}

/** Streak, this week's pace, points and course counts. */
export function TodayPanel({
  activity,
  points,
  inProgress,
  completed,
  isNewLearner,
}: {
  activity: StudentDashboardActivity | null;
  points: number | null;
  inProgress: number | null;
  completed: number | null;
  /** No courses yet: skip the wall of zeros and missed days. */
  isNewLearner: boolean;
}) {
  const diff = activity ? activity.lessons_this_week - activity.lessons_last_week : 0;
  const streak = activity?.streak_days ?? 0;
  return (
    <section aria-labelledby="today-heading" className={`${CARD} flex flex-col gap-5 p-5 sm:p-6 ${isNewLearner ? "lg:self-start" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 id="today-heading" className="text-xs font-semibold uppercase tracking-wider text-muted">
            Today
          </h2>
          {activity ? (
            <p className="flex items-center gap-2 text-2xl font-bold tracking-tight text-foreground">
              <FlameIcon className={`h-6 w-6 ${streak > 0 ? "text-orange-500" : "text-muted"}`} />
              {plural(streak, "day")}
              <span className="text-sm font-medium text-muted">streak</span>
            </p>
          ) : (
            <p className="text-sm text-muted">Your activity couldn&apos;t be loaded right now.</p>
          )}
        </div>
        {/* With no streak yet the page subtitle already says what to do. */}
        {activity && (activity.studied_today || streak > 0) && (
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
              activity.studied_today
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                : "bg-accent/15 text-foreground"
            }`}
          >
            {activity.studied_today ? "Done for today" : "1 lesson to go"}
          </span>
        )}
      </div>

      {activity && (
        <>
          <WeekDots activity={activity} isNewLearner={isNewLearner} />
          <p className="-mt-1 text-sm text-muted">
            {isNewLearner && !activity.studied_today
              ? "Finish your first lesson to start a streak and earn points."
              : activity.studied_today
                ? "Nice work today. Come back tomorrow to keep it going."
                : streak > 0
                  ? "1 lesson today keeps your streak alive."
                  : "Finish 1 lesson today to start a streak."}
          </p>
        </>
      )}

      {!isNewLearner && (
        <div className="mt-auto grid grid-cols-2 gap-2.5">
          {activity && (
            <Stat
              label="This week"
              value={plural(activity.lessons_this_week, "lesson")}
              hint={
                diff === 0 ? (
                  "Same as last week"
                ) : (
                  <span className={diff > 0 ? "text-emerald-700 dark:text-emerald-400" : undefined}>
                    {diff > 0 ? "▲" : "▼"} {Math.abs(diff)} vs last week
                  </span>
                )
              }
            />
          )}
          {points !== null && (
            <Stat
              label="Points"
              value={
                <span className="inline-flex items-center gap-1">
                  <StarIcon className="h-4 w-4 text-accent" />
                  {points.toLocaleString("en-IN")}
                </span>
              }
              hint={
                <Link href="/student/leaderboard" className={`rounded-sm hover:text-foreground ${FOCUS}`}>
                  Leaderboard
                </Link>
              }
            />
          )}
          {inProgress !== null && <Stat label="In progress" value={plural(inProgress, "course")} />}
          {completed !== null && (
            <Stat
              label="Completed"
              value={completed.toLocaleString("en-IN")}
              hint={
                activity ? (
                  <Link href="/student/certificates" className={`rounded-sm hover:text-foreground ${FOCUS}`}>
                    {plural(activity.certificates_earned, "certificate")}
                  </Link>
                ) : undefined
              }
            />
          )}
        </div>
      )}
    </section>
  );
}
