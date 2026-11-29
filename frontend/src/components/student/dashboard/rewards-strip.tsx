import Link from "next/link";

import { TrophyIcon } from "@/components/ui/icons";
import type {
  AchievementStudent,
  Leaderboard,
  MilestoneStudent,
  StudentDashboardActivity,
  StudentEnrollmentSummary,
} from "@/lib/types";

import { CARD, FOCUS, ProgressBar, SectionHeader, plural } from "./ui";

const CELL = "flex min-w-0 flex-col gap-3 p-5";
const CELL_LABEL = "text-xs font-semibold uppercase tracking-wider text-muted";

function BadgeIcon({ src, size = "h-10 w-10" }: { src: string | null; size?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={`${size} shrink-0 object-contain`} />;
  }
  return (
    <span aria-hidden="true" className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-accent/15 text-foreground`}>
      <TrophyIcon className="h-5 w-5" />
    </span>
  );
}

function MilestoneCell({
  activity,
  milestones,
  closest,
}: {
  activity: StudentDashboardActivity | null;
  milestones: MilestoneStudent[] | null;
  closest: StudentEnrollmentSummary | undefined;
}) {
  const next = activity?.next_milestone ?? null;
  const earned = milestones?.filter((m) => m.earned).length ?? null;
  return (
    <div className={CELL}>
      <Link href="/student/milestones" className={`${CELL_LABEL} w-fit rounded-sm hover:text-foreground ${FOCUS}`}>
        {next ? "Next milestone" : "Milestones"}
      </Link>
      {next ? (
        <div className="flex items-center gap-3">
          <BadgeIcon src={next.icon_url} size="h-11 w-11" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <strong className="truncate text-sm font-semibold text-foreground">{next.title}</strong>
            <ProgressBar percent={(next.current / Math.max(1, next.threshold)) * 100} label={`${next.title} progress`} className="h-2" />
            <span className="text-xs text-muted">
              {next.current} of{" "}
              {next.trigger_type === "COURSES_COMPLETED"
                ? `${plural(next.threshold, "course")} completed`
                : `${plural(next.threshold, "certificate")} earned`}
            </span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted">
          {milestones && milestones.length > 0 ? "You've earned every milestone. Impressive!" : "Finish courses to earn milestones."}
        </p>
      )}
      <p className="mt-auto text-xs text-muted">
        {next?.trigger_type === "COURSES_COMPLETED" && closest
          ? `${closest.title} is ${Math.round(closest.percent)}% done`
          : earned !== null && milestones && milestones.length > 0
            ? `${earned} of ${plural(milestones.length, "milestone")} earned`
            : null}
      </p>
    </div>
  );
}

function BadgesCell({
  milestones,
  achievements,
}: {
  milestones: MilestoneStudent[] | null;
  achievements: AchievementStudent[] | null;
}) {
  const badges = [...(milestones ?? []).filter((m) => m.earned), ...(achievements ?? []).filter((a) => a.earned)]
    .sort((a, b) => new Date(b.earned_at ?? 0).getTime() - new Date(a.earned_at ?? 0).getTime())
    .slice(0, 4);
  return (
    <div className={CELL}>
      <Link href="/student/achievements" className={`${CELL_LABEL} w-fit rounded-sm hover:text-foreground ${FOCUS}`}>
        Latest badges
      </Link>
      {badges.length === 0 ? (
        <p className="text-sm text-muted">Complete lessons and quizzes to start earning badges.</p>
      ) : (
        <ul className="grid grid-cols-4 gap-2">
          {badges.map((badge) => (
            <li key={badge.id} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
              <BadgeIcon src={badge.icon_url} />
              <span className="line-clamp-2 text-[11px] leading-tight text-muted">{badge.title}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RankCell({ leaderboard, userId }: { leaderboard: Leaderboard; userId: string }) {
  const me = leaderboard.entries.find((entry) => entry.user_id === userId) ?? leaderboard.me;
  const above = me ? leaderboard.entries.find((entry) => entry.rank === me.rank - 1) : undefined;
  return (
    <div className={CELL}>
      <Link href="/student/leaderboard" className={`${CELL_LABEL} w-fit rounded-sm hover:text-foreground ${FOCUS}`}>
        Leaderboard
      </Link>
      {me ? (
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-orange-500 text-accent-foreground">
            <TrophyIcon className="h-5 w-5" />
          </span>
          <div className="flex min-w-0 flex-col">
            <strong className="text-2xl font-bold tabular-nums leading-tight text-foreground">#{me.rank}</strong>
            <span className="text-xs text-muted">{plural(me.points, "point")} all time</span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted">Unranked. Earn points to join the board.</p>
      )}
      <p className="mt-auto text-xs text-muted">
        {me
          ? me.rank === 1
            ? "You're top of the board"
            : above
              ? `${plural(above.points - me.points + 1, "pt")} to pass #${above.rank}`
              : "See the full board"
          : null}
      </p>
    </div>
  );
}

/** Next milestone, latest badges and leaderboard rank, linking to the Rewards hub. */
export function RewardsStrip({
  activity,
  milestones,
  achievements,
  leaderboard,
  userId,
  closest,
}: {
  activity: StudentDashboardActivity | null;
  milestones: MilestoneStudent[] | null;
  achievements: AchievementStudent[] | null;
  leaderboard: Leaderboard | null;
  userId: string;
  closest: StudentEnrollmentSummary | undefined;
}) {
  const showMilestone = Boolean(activity?.next_milestone || milestones?.length);
  const showBadges = Boolean(milestones || achievements);
  const cells = [showMilestone, showBadges, Boolean(leaderboard)].filter(Boolean).length;
  if (cells === 0) return null;
  const cols = cells === 3 ? "md:grid-cols-3" : cells === 2 ? "md:grid-cols-2" : "";
  return (
    <section aria-labelledby="rewards-heading" className="flex flex-col gap-3">
      <SectionHeader id="rewards-heading" title="Rewards" href="/student/milestones" linkLabel="Rewards hub" />
      <div
        className={`${CARD} grid divide-y divide-border overflow-hidden ${cols} md:divide-x md:divide-y-0`}
      >
        {showMilestone && <MilestoneCell activity={activity} milestones={milestones} closest={closest} />}
        {showBadges && <BadgesCell milestones={milestones} achievements={achievements} />}
        {leaderboard && <RankCell leaderboard={leaderboard} userId={userId} />}
      </div>
    </section>
  );
}
