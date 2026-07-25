import { LeaderboardEntry } from "@/lib/types";
import { TrophyIcon } from "@/components/ui/icons";

/** Ranked list of leaderboard entries -- rank badge (trophy for top 3, #N
 * otherwise), name, points. Purely presentational: no fetch, no window
 * toggle. Shared by the full /student/leaderboard page and the Community
 * sidebar's "Top Learners" widget. */
export function LeaderboardList({
  entries,
  highlightUserId,
}: {
  entries: LeaderboardEntry[];
  highlightUserId?: string;
}) {
  return (
    <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
      {entries.map((entry) => {
        const isHighlighted = entry.user_id === highlightUserId;
        return (
          <li
            key={entry.user_id}
            className={`flex items-center justify-between gap-3 px-4 py-3 text-sm ${
              isHighlighted ? "bg-accent/10" : ""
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
              <span className={`font-medium ${isHighlighted ? "text-accent" : "text-foreground"}`}>
                {entry.name}
                {isHighlighted && " (you)"}
              </span>
            </div>
            <span className="font-semibold text-accent">{entry.points} pts</span>
          </li>
        );
      })}
    </ul>
  );
}
