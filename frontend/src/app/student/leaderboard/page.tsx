import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Leaderboard, LeaderboardWindow } from "@/lib/types";
import { LeaderboardList } from "@/components/leaderboard/leaderboard-list";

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
      {/* Readable cap inside the full-width dashboard page. */}
      <div className="flex w-full max-w-3xl flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Leaderboard</h1>
            <p className="text-sm text-muted">Ranked by points earned from milestones and achievements.</p>
          </div>
          <div className="flex gap-2 text-sm">
            <a
              href="/student/leaderboard?window=all_time"
              className={`rounded-md border px-3 py-1.5 ${
                activeWindow === "all_time" ? "border-accent bg-accent/10 text-accent" : "border-border"
              }`}
            >
              All-time
            </a>
            <a
              href="/student/leaderboard?window=month"
              className={`rounded-md border px-3 py-1.5 ${
                activeWindow === "month" ? "border-accent bg-accent/10 text-accent" : "border-border"
              }`}
            >
              This month
            </a>
          </div>
        </div>

        {leaderboard.entries.length === 0 ? (
          <p className="text-sm text-muted">
            No points earned yet for this window. Complete a course or quiz to get on the board.
          </p>
        ) : (
          <LeaderboardList entries={leaderboard.entries} highlightUserId={session.userId} />
        )}

        {!isInTopList && leaderboard.me && (
          <div className="flex items-center justify-between gap-3 rounded-md border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
            <span className="font-medium text-accent">
              Your rank: #{leaderboard.me.rank}
            </span>
            <span className="font-semibold text-accent">{leaderboard.me.points} pts</span>
          </div>
        )}
      </div>
    </main>
  );
}
