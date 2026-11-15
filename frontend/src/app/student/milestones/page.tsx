import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LearningPathCatalogItem, MilestoneStudent } from "@/lib/types";
import { TrophyIcon } from "@/components/ui/icons";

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
    apiFetch<LearningPathCatalogItem[]>("/api/catalog/learning-paths"),
  ]);
  const pathTitleById = new Map(learningPaths.map((lp) => [lp.id, lp.title]));
  const earnedCount = milestones.filter((m) => m.earned).length;

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-xl font-semibold">My Milestones</h1>
        <p className="text-sm text-muted">
          {earnedCount} of {milestones.length} earned — progress-tier badges awarded automatically as you
          complete courses, earn certificates, and finish learning paths.
        </p>
      </div>

      {milestones.length === 0 ? (
        <p className="text-sm text-muted">No milestones have been set up yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {milestones.map((milestone) => (
            <li
              key={milestone.id}
              className={`flex flex-col gap-3 rounded-lg border p-5 ${
                milestone.earned ? "border-border bg-surface" : "border-border bg-surface opacity-60"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <h2 className="truncate text-base font-semibold">{milestone.title}</h2>
                  {milestone.description && (
                    <p className="text-xs text-muted">{milestone.description}</p>
                  )}
                  {!milestone.earned && (
                    <p className="text-xs text-muted">
                      {targetLabel(milestone, pathTitleById.get(milestone.learning_path_id ?? ""))}
                    </p>
                  )}
                  <p className="text-xs font-medium text-accent">
                    {milestone.earned
                      ? `Earned ${milestone.earned_at ? new Date(milestone.earned_at).toLocaleDateString() : ""}`
                      : `Earn ${milestone.points} points`}
                  </p>
                </div>
                {milestone.icon_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={milestone.icon_url}
                    alt=""
                    className={`h-10 w-10 shrink-0 object-contain ${milestone.earned ? "" : "grayscale"}`}
                  />
                ) : (
                  <TrophyIcon
                    className={`h-8 w-8 shrink-0 ${milestone.earned ? "text-accent" : "text-muted"}`}
                  />
                )}
              </div>
              {milestone.earned && (
                <span className="w-fit rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
                  +{milestone.points} points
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
