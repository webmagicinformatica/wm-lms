import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Leaderboard, LeaderboardWindow } from "@/lib/types";
import { TrophyIcon } from "@/components/ui/icons";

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
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-8">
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
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
          {leaderboard.entries.map((entry) => {
            const isMe = entry.user_id === session.userId;
            return (
              <li
                key={entry.user_id}
                className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${
                  isMe ? "bg-accent/10" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex w-8 shrink-0 items-center justify-center text-center font-semibold text-muted">
                    {entry.rank <= 3 ? (
                      <TrophyIcon
                        className={`h-5 w-5 ${
                          entry.rank === 1
                            ? "text-yellow-500"
                            : entry.rank === 2
                              ? "text-slate-400"
                              : "text-amber-700"
                        }`}
                      />
                    ) : (
                      `#${entry.rank}`
                    )}
                  </span>
                  <span className={`font-medium ${isMe ? "text-accent" : "text-foreground"}`}>
                    {entry.name}
                    {isMe && " (you)"}
                  </span>
                </div>
                <span className="font-semibold text-accent">{entry.points} pts</span>
              </li>
            );
          })}
        </ul>
      )}

      {!isInTopList && leaderboard.me && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
          <span className="font-medium text-accent">
            Your rank: #{leaderboard.me.rank}
          </span>
          <span className="font-semibold text-accent">{leaderboard.me.points} pts</span>
        </div>
      )}
    </main>
  );
}
