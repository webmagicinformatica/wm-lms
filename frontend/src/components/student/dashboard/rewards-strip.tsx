import Link from "next/link";

import { ChevronRightIcon, TrophyIcon, UsersIcon } from "@/components/ui/icons";
import type { DashboardReferrals } from "@/lib/student-dashboard";
import type {
  AchievementStudent,
  Leaderboard,
  MilestoneStudent,
  StudentDashboardActivity,
  StudentEnrollmentSummary,
} from "@/lib/types";

import { CARD, FOCUS, ProgressBar, SectionHeader, plural } from "./ui";

const CELL = "flex min-w-0 flex-col gap-3 bg-surface p-5";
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

function ReferCell({ referrals }: { referrals: DashboardReferrals | null }) {
  const progress = referrals ? referrals.per_credit - referrals.next_credit_in : 0;
  return (
    <div className={CELL}>
      <Link href="/student/referrals" className={`${CELL_LABEL} w-fit rounded-sm hover:text-foreground ${FOCUS}`}>
        Refer a friend
      </Link>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300">
          <UsersIcon className="h-5 w-5" />
        </span>
        <p className="min-w-0 text-sm text-foreground">
          {referrals
            ? `Every ${plural(referrals.per_credit, "friend")} you sign up = 1 free mock-test pack.`
            : "Invite friends who sign up and earn free mock-test packs."}
        </p>
      </div>
      {referrals && (
        <div className="flex flex-col gap-1.5">
          <ProgressBar percent={(progress / Math.max(1, referrals.per_credit)) * 100} label="Progress to your next credit" className="h-2" />
          <span className="text-xs text-muted">
            {plural(referrals.next_credit_in, "more sign-up")} for your next credit
            {referrals.credits_available > 0 ? ` · ${plural(referrals.credits_available, "credit")} to use` : ""}
          </span>
        </div>
      )}
      <Link
        href="/student/referrals"
        className={`group mt-auto inline-flex w-fit items-center gap-0.5 rounded-sm text-sm font-semibold text-foreground hover:text-accent ${FOCUS}`}
      >
        Share your link
        <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

const COLS: Record<number, string> = { 1: "", 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-2 xl:grid-cols-4" };

/** Next milestone, latest badges, leaderboard rank and Refer a friend. */
export function RewardsStrip({
  activity,
  milestones,
  achievements,
  leaderboard,
  userId,
  closest,
  referrals,
}: {
  activity: StudentDashboardActivity | null;
  milestones: MilestoneStudent[] | null;
  achievements: AchievementStudent[] | null;
  leaderboard: Leaderboard | null;
  userId: string;
  closest: StudentEnrollmentSummary | undefined;
  referrals: DashboardReferrals | null;
}) {
  const showMilestone = Boolean(activity?.next_milestone || milestones?.length);
  const showBadges = Boolean(milestones || achievements);
  // Refer a friend always shows (owner, 29 Nov: it lives on the dashboard).
  const cells = [showMilestone, showBadges, Boolean(leaderboard), true].filter(Boolean).length;
  return (
    <section aria-labelledby="rewards-heading" className="flex flex-col gap-3">
      <SectionHeader id="rewards-heading" title="Rewards" href="/student/milestones" linkLabel="Rewards hub" />
      {/* gap-px over a border-coloured card draws the dividers for any column count. */}
      <div className={`${CARD} grid gap-px overflow-hidden bg-border! ${COLS[cells]}`}>
        {showMilestone && <MilestoneCell activity={activity} milestones={milestones} closest={closest} />}
        {showBadges && <BadgesCell milestones={milestones} achievements={achievements} />}
        {leaderboard && <RankCell leaderboard={leaderboard} userId={userId} />}
        <ReferCell referrals={referrals} />
      </div>
    </section>
  );
}
