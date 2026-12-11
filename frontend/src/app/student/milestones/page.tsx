import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LearningPathCatalogItem, MilestoneStudent } from "@/lib/types";
import { TrophyIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/empty-state";
import { BadgeCard } from "@/components/student/badge-card";
import { HubTabs, REWARDS_TABS } from "@/components/student/hub-tabs";

function targetLabel(milestone: MilestoneStudent, pathTitle: string | undefined): string {
  switch (milestone.trigger_type) {
    case "COURSES_COMPLETED":
      return `Complete ${milestone.threshold} course${milestone.threshold === 1 ? "" : "s"}`;
    case "CERTIFICATES_EARNED":
      return `Earn ${milestone.threshold} certificate${milestone.threshold === 1 ? "" : "s"}`;
    case "LEARNING_PATH_COMPLETED":
      return pathTitle ? `Complete the "${pathTitle}" learning path` : "Complete any learning path";
  }
}

export default async function MyMilestonesPage() {
  await requireRole("ADMIN", "STUDENT");

  const [milestones, learningPaths] = await Promise.all([
    apiFetch<MilestoneStudent[]>("/api/student/milestones"),
    // 404 while courses are hidden from the site (P6-22): titles just fall back.
    apiFetch<LearningPathCatalogItem[]>("/api/catalog/learning-paths").catch(() => [] as LearningPathCatalogItem[]),
  ]);
  const pathTitleById = new Map(learningPaths.map((lp) => [lp.id, lp.title]));
  const earnedCount = milestones.filter((m) => m.earned).length;

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={REWARDS_TABS} label="Rewards" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Milestones</h1>
        <p className="mt-1 text-sm text-muted">
          {earnedCount} of {milestones.length} earned — progress-tier badges awarded automatically as you
          complete courses, earn certificates, and finish learning paths.
        </p>
      </div>

      {milestones.length === 0 ? (
        <EmptyState icon={<TrophyIcon />} title="No milestones yet">
          Milestones haven&apos;t been set up yet. Check back soon.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {milestones.map((milestone) => (
            <BadgeCard
              key={milestone.id}
              title={milestone.title}
              description={milestone.description}
              iconUrl={milestone.icon_url}
              points={milestone.points}
              earned={milestone.earned}
              earnedAt={milestone.earned_at}
              requirement={targetLabel(milestone, pathTitleById.get(milestone.learning_path_id ?? ""))}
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
