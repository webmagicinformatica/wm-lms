import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AchievementStudent } from "@/lib/types";
import { TrophyIcon } from "@/components/ui/icons";

export default async function MyAchievementsPage() {
  await requireRole("ADMIN", "STUDENT");

  const achievements = await apiFetch<AchievementStudent[]>("/api/student/achievements");
  const earnedCount = achievements.filter((a) => a.earned).length;

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-xl font-semibold">My Achievements</h1>
        <p className="text-sm text-muted">
          {earnedCount} of {achievements.length} earned — one-off skill badges for quiz performance and
          special recognitions.
        </p>
      </div>

      {achievements.length === 0 ? (
        <p className="text-sm text-muted">No achievements have been set up yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {achievements.map((achievement) => (
            <li
              key={achievement.id}
              className={`flex flex-col gap-3 rounded-lg border p-5 ${
                achievement.earned ? "border-border bg-surface" : "border-border bg-surface opacity-60"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <h2 className="truncate text-base font-semibold">{achievement.title}</h2>
                  {achievement.description && (
                    <p className="text-xs text-muted">{achievement.description}</p>
                  )}
                  <p className="text-xs font-medium text-accent">
                    {achievement.earned
                      ? `Earned ${achievement.earned_at ? new Date(achievement.earned_at).toLocaleDateString() : ""}`
                      : `Earn ${achievement.points} points`}
                  </p>
                </div>
                {achievement.icon_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={achievement.icon_url}
                    alt=""
                    className={`h-10 w-10 shrink-0 object-contain ${achievement.earned ? "" : "grayscale"}`}
                  />
                ) : (
                  <TrophyIcon
                    className={`h-8 w-8 shrink-0 ${achievement.earned ? "text-accent" : "text-muted"}`}
                  />
                )}
              </div>
              {achievement.earned && (
                <span className="w-fit rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
                  +{achievement.points} points
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <Link href="/student/leaderboard" className="w-fit text-sm text-accent underline hover:text-accent-hover">
        View leaderboard
      </Link>
    </main>
  );
}
