import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Leaderboard, LeaderboardWindow } from "@/lib/types";
import { LeaderboardList } from "@/components/leaderboard/leaderboard-list";
import { EmptyState } from "@/components/ui/empty-state";
import { TrophyIcon } from "@/components/ui/icons";
import { HubTabs, REWARDS_TABS } from "@/components/student/hub-tabs";

const WINDOWS: { key: LeaderboardWindow; label: string }[] = [
  { key: "all_time", label: "All-time" },
  { key: "month", label: "This month" },
];

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ window?: string }>;
}) {
  const session = await requireRole("ADMIN", "STUDENT");
  const { window: windowParam } = await searchParams;
  const activeWindow: LeaderboardWindow = windowParam === "month" ? "month" : "all_time";
  const leaderboard = await apiFetch<Leaderboard>(`/api/leaderboard?window=${activeWindow}`);
  const isInTopList = leaderboard.entries.some((e) => e.user_id === session.userId);

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={REWARDS_TABS} label="Rewards" />
      <div className="flex max-w-3xl flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leaderboard</h1>
          <p className="mt-1 text-sm text-muted">Ranked by points earned from milestones and achievements.</p>
        </div>
        <nav aria-label="Leaderboard period" className="flex gap-1 rounded-xl border border-border bg-surface p-1 text-sm">
          {WINDOWS.map(({ key, label }) => {
            const active = key === activeWindow;
            return (
              <Link
                key={key}
                href={`/student/leaderboard?window=${key}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 items-center rounded-lg px-3.5 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${
                  active ? "bg-accent text-accent-foreground" : "text-muted hover:bg-background hover:text-foreground"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex w-full max-w-3xl flex-col gap-4">
        {leaderboard.entries.length === 0 ? (
          <EmptyState icon={<TrophyIcon />} title="No points earned yet">
            {activeWindow === "month" ? "Nobody has earned points this month." : "Nobody has earned points yet."} Complete a
            course or quiz to get on the board.
          </EmptyState>
        ) : (
          <LeaderboardList entries={leaderboard.entries} highlightUserId={session.userId} />
        )}

        {!isInTopList && leaderboard.me && (
          <div className="flex items-center justify-between gap-3 rounded-md border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
            <span className="font-medium text-foreground">Your rank: #{leaderboard.me.rank}</span>
            <span className="font-semibold text-foreground">{leaderboard.me.points} pts</span>
          </div>
        )}
      </div>
    </main>
  );
}
