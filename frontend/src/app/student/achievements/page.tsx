import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AchievementStudent } from "@/lib/types";
import { TrophyIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/empty-state";
import { BadgeCard } from "@/components/student/badge-card";
import { HubTabs, REWARDS_TABS } from "@/components/student/hub-tabs";

export default async function MyAchievementsPage() {
  await requireRole("ADMIN", "STUDENT");

  const achievements = await apiFetch<AchievementStudent[]>("/api/student/achievements");
  const earnedCount = achievements.filter((a) => a.earned).length;

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={REWARDS_TABS} label="Rewards" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Achievements</h1>
        <p className="mt-1 text-sm text-muted">
          {earnedCount} of {achievements.length} earned — one-off skill badges for quiz performance and
          special recognitions.
        </p>
      </div>

      {achievements.length === 0 ? (
        <EmptyState icon={<TrophyIcon />} title="No achievements yet">
          Achievements haven&apos;t been set up yet. Check back soon.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {achievements.map((achievement) => (
            <BadgeCard
              key={achievement.id}
              title={achievement.title}
              description={achievement.description}
              iconUrl={achievement.icon_url}
              points={achievement.points}
              earned={achievement.earned}
              earnedAt={achievement.earned_at}
            />
          ))}
        </ul>
      )}

      <Link href="/student/leaderboard" className="w-fit rounded-sm text-sm font-medium text-foreground underline decoration-accent decoration-2 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
        View leaderboard
      </Link>
    </main>
  );
}
