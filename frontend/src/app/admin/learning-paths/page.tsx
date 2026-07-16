import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LearningPath, LearningPathDetail } from "@/lib/types";
import { AdminLearningPathsTable, LearningPathRow } from "@/components/admin/admin-learning-paths-table";
import { AdminPageTabs, LEARNING_PATHS_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminLearningPathsPage() {
  await requireRole("ADMIN");
  const paths = await apiFetch<LearningPath[]>("/api/admin/learning-paths");

  const courseCounts = await Promise.all(
    paths.map((path) =>
      apiFetch<LearningPathDetail>(`/api/admin/learning-paths/${path.id}`).then((detail) => detail.items.length),
    ),
  );

  const rows: LearningPathRow[] = paths.map((path, i) => ({
    ...path,
    courseCount: courseCounts[i],
  }));

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={LEARNING_PATHS_TABS} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Learning Paths</h1>
          <p className="text-sm text-muted">{paths.length} total</p>
        </div>
        <Link
          href="/admin/learning-paths/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Learning Path
        </Link>
      </div>

      {paths.length === 0 ? (
        <p className="text-sm text-muted">No learning paths yet.</p>
      ) : (
        <AdminLearningPathsTable paths={rows} />
      )}
    </main>
  );
}
