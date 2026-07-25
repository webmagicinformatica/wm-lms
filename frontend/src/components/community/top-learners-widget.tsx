import Link from "next/link";

import { apiFetch, ApiError } from "@/lib/api-client";
import { Leaderboard } from "@/lib/types";
import { LeaderboardList } from "@/components/leaderboard/leaderboard-list";
import { TrophyIcon } from "@/components/ui/icons";

/** Sidebar leaderboard widget for the Community page. The leaderboard
 * endpoint is gated to STUDENT/ADMIN (it's a course-completion gamification
 * feature, not community-specific), so anonymous/INSTRUCTOR viewers just
 * get nothing rendered here -- same graceful-degradation idiom as
 * components/reviews/review-stack.tsx returning null when there's nothing
 * to show. */
export async function TopLearnersWidget() {
  let leaderboard: Leaderboard | null = null;
  try {
    leaderboard = await apiFetch<Leaderboard>("/api/leaderboard?window=all_time");
  } catch (err) {
    if (!(err instanceof ApiError) || (err.status !== 401 && err.status !== 403)) throw err;
    return null;
  }

  if (leaderboard.entries.length === 0) return null;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <TrophyIcon className="h-5 w-5 text-accent" />
        <h3 className="font-semibold text-foreground">Top Learners</h3>
      </div>
      <LeaderboardList entries={leaderboard.entries.slice(0, 5)} />
      <Link href="/student/leaderboard" className="text-sm font-medium text-accent hover:underline">
        View leaderboard &rarr;
      </Link>
    </div>
  );
}
