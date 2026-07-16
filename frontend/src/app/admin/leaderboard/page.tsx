import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Leaderboard, LeaderboardWindow } from "@/lib/types";
import { AdminPageTabs, GAMIFICATION_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminLeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ window?: string }>;
}) {
  await requireRole("ADMIN");
  const { window: windowParam } = await searchParams;
  const activeWindow: LeaderboardWindow = windowParam === "month" ? "month" : "all_time";
  const leaderboard = await apiFetch<Leaderboard>(`/api/leaderboard?window=${activeWindow}`);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={GAMIFICATION_TABS} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Leaderboard</h1>
          <p className="mt-1 text-sm text-muted">
            Students ranked by points earned from milestones and achievements.
          </p>
        </div>
        <div className="flex gap-2 text-sm">
          <a
            href="/admin/leaderboard?window=all_time"
            className={`rounded-md border px-3 py-1.5 ${
              activeWindow === "all_time" ? "border-accent bg-accent/10 text-accent" : "border-border"
            }`}
          >
            All-time
          </a>
          <a
            href="/admin/leaderboard?window=month"
            className={`rounded-md border px-3 py-1.5 ${
              activeWindow === "month" ? "border-accent bg-accent/10 text-accent" : "border-border"
            }`}
          >
            This month
          </a>
        </div>
      </div>

      {leaderboard.entries.length === 0 ? (
        <p className="text-sm text-muted">No points earned yet for this window.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
          {leaderboard.entries.map((entry) => (
            <li key={entry.user_id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="flex items-center gap-3">
                <span className="w-8 shrink-0 text-center font-semibold text-muted">#{entry.rank}</span>
                <span className="font-medium text-foreground">{entry.name}</span>
              </div>
              <span className="font-semibold text-accent">{entry.points} pts</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
