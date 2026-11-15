import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LearningPath, Milestone } from "@/lib/types";
import {
  createMilestoneAction,
  deleteMilestoneAction,
  updateMilestoneAction,
} from "@/app/admin/milestones/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { AdminPageTabs, GAMIFICATION_TABS } from "@/components/admin/admin-page-tabs";

const TRIGGER_LABELS: Record<Milestone["trigger_type"], string> = {
  COURSES_COMPLETED: "Courses completed (threshold)",
  CERTIFICATES_EARNED: "Certificates earned (threshold)",
  LEARNING_PATH_COMPLETED: "Learning path completed",
};

function MilestoneRow({ milestone, learningPaths }: { milestone: Milestone; learningPaths: LearningPath[] }) {
  const iconInputId = `milestone-icon-${milestone.id}`;
  return (
    <li className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4">
      <form
        action={updateMilestoneAction.bind(null, milestone.id)}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          {milestone.icon_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={milestone.icon_url} alt="" className="h-8 w-8 rounded object-contain" />
          ) : null}
          <input
            name="title"
            defaultValue={milestone.title}
            required
            className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
          />
          <span className="shrink-0 rounded-full bg-background px-2 py-1 text-xs text-muted">
            {TRIGGER_LABELS[milestone.trigger_type]}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-muted">
            Points
            <input
              name="points"
              type="number"
              min={0}
              defaultValue={milestone.points}
              className="w-20 rounded-md border border-border bg-surface px-2 py-1.5 text-sm"
            />
          </label>
          {milestone.trigger_type !== "LEARNING_PATH_COMPLETED" ? (
            <label className="flex items-center gap-1.5 text-xs text-muted">
              Threshold
              <input
                name="threshold"
                type="number"
                min={1}
                defaultValue={milestone.threshold ?? ""}
                className="w-20 rounded-md border border-border bg-surface px-2 py-1.5 text-sm"
              />
            </label>
          ) : (
            <label className="flex items-center gap-1.5 text-xs text-muted">
              Path
              <select
                name="learning_path_id"
                defaultValue={milestone.learning_path_id ?? ""}
                className="rounded-md border border-border bg-surface px-2 py-1.5 text-sm"
              >
                <option value="">Any path</option>
                {learningPaths.map((lp) => (
                  <option key={lp.id} value={lp.id}>
                    {lp.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <input id={iconInputId} name="icon_url" type="hidden" defaultValue={milestone.icon_url ?? ""} />
          <FileUploadField targetInputId={iconInputId} kind="MILESTONE_ICON" />
          <textarea
            name="description"
            defaultValue={milestone.description ?? ""}
            placeholder="Description"
            rows={1}
            className="min-w-[10rem] flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-sm"
          />
          <SubmitButton className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-background">
            Save
          </SubmitButton>
        </div>
      </form>
      <div className="flex items-center justify-between">
        <Link
          href={`/admin/milestones/${milestone.id}/award`}
          className="text-xs text-accent underline hover:text-accent-hover"
        >
          Manage awards
        </Link>
        <form action={deleteMilestoneAction.bind(null, milestone.id)}>
          <ConfirmSubmitButton
            className="text-xs text-red-600"
            title={`Delete "${milestone.title}"?`}
            message="This cannot be undone."
          >
            Delete
          </ConfirmSubmitButton>
        </form>
      </div>
    </li>
  );
}

export default async function AdminMilestonesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;
  const [milestones, learningPaths] = await Promise.all([
    apiFetch<Milestone[]>("/api/admin/milestones"),
    apiFetch<LearningPath[]>("/api/admin/learning-paths"),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={GAMIFICATION_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Milestones</h1>
        <p className="mt-1 text-sm text-muted">
          Sequential progress-tier badges, auto-awarded when a student crosses a threshold (courses
          completed, certificates earned) or finishes a learning path. Each carries a point value that
          feeds the leaderboard.
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <form
        action={createMilestoneAction}
        className="flex flex-wrap items-end gap-3 rounded-md border border-border bg-surface p-4"
      >
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Title
          <input
            name="title"
            required
            placeholder="e.g. Complete 5 courses"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Trigger
          <select name="trigger_type" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="COURSES_COMPLETED">Courses completed</option>
            <option value="CERTIFICATES_EARNED">Certificates earned</option>
            <option value="LEARNING_PATH_COMPLETED">Learning path completed</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Threshold
          <input
            name="threshold"
            type="number"
            min={1}
            placeholder="e.g. 5"
            className="w-24 rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Learning path
          <select
            name="learning_path_id"
            className="rounded-md border border-border bg-surface px-3 py-2"
          >
            <option value="">Any / N/A</option>
            {learningPaths.map((lp) => (
              <option key={lp.id} value={lp.id}>
                {lp.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Points
          <input
            name="points"
            type="number"
            min={0}
            defaultValue={0}
            className="w-20 rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Icon (optional)
          <input id="new-milestone-icon-url" name="icon_url" type="hidden" />
          <FileUploadField targetInputId="new-milestone-icon-url" kind="MILESTONE_ICON" />
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Description
          <input
            name="description"
            placeholder="Shown to students"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Add
        </SubmitButton>
      </form>
      <p className="-mt-4 text-xs text-muted">
        Threshold applies to Courses completed / Certificates earned. Learning path applies only to the
        Learning path completed trigger (leave as &quot;Any / N/A&quot; to match any path).
      </p>

      {milestones.length === 0 ? (
        <p className="text-sm text-muted">No milestones yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {milestones.map((milestone) => (
            <MilestoneRow key={milestone.id} milestone={milestone} learningPaths={learningPaths} />
          ))}
        </ul>
      )}
    </main>
  );
}
