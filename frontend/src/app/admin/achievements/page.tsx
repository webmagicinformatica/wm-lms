import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Achievement, Quiz } from "@/lib/types";
import {
  createAchievementAction,
  deleteAchievementAction,
  updateAchievementAction,
} from "@/app/admin/achievements/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { AdminPageTabs, GAMIFICATION_TABS } from "@/components/admin/admin-page-tabs";

const TRIGGER_LABELS: Record<Achievement["trigger_type"], string> = {
  QUIZ_PERFECT_SCORE: "Perfect quiz score",
  QUIZZES_PASSED_COUNT: "Quizzes passed (threshold)",
  ADMIN_MANUAL: "Admin-awarded only",
};

function AchievementRow({ achievement, quizzes }: { achievement: Achievement; quizzes: Quiz[] }) {
  const iconInputId = `achievement-icon-${achievement.id}`;
  return (
    <li className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4">
      <form action={updateAchievementAction.bind(null, achievement.id)} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {achievement.icon_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={achievement.icon_url} alt="" className="h-8 w-8 rounded object-contain" />
          ) : null}
          <input
            name="title"
            defaultValue={achievement.title}
            required
            className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
          />
          <span className="shrink-0 rounded-full bg-background px-2 py-1 text-xs text-muted">
            {TRIGGER_LABELS[achievement.trigger_type]}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-muted">
            Points
            <input
              name="points"
              type="number"
              min={0}
              defaultValue={achievement.points}
              className="w-20 rounded-md border border-border bg-surface px-2 py-1.5 text-sm"
            />
          </label>
          {achievement.trigger_type === "QUIZZES_PASSED_COUNT" && (
            <label className="flex items-center gap-1.5 text-xs text-muted">
              Threshold
              <input
                name="threshold"
                type="number"
                min={1}
                defaultValue={achievement.threshold ?? ""}
                className="w-20 rounded-md border border-border bg-surface px-2 py-1.5 text-sm"
              />
            </label>
          )}
          {achievement.trigger_type === "QUIZ_PERFECT_SCORE" && (
            <span className="text-xs text-muted">
              Quiz: {quizzes.find((q) => q.id === achievement.quiz_id)?.title ?? "Any quiz"}
            </span>
          )}
          <input id={iconInputId} name="icon_url" type="hidden" defaultValue={achievement.icon_url ?? ""} />
          <FileUploadField targetInputId={iconInputId} kind="ACHIEVEMENT_ICON" />
          <textarea
            name="description"
            defaultValue={achievement.description ?? ""}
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
          href={`/admin/achievements/${achievement.id}/award`}
          className="text-xs text-accent underline hover:text-accent-hover"
        >
          Manage awards
        </Link>
        <form action={deleteAchievementAction.bind(null, achievement.id)}>
          <ConfirmSubmitButton
            className="text-xs text-red-600"
            title={`Delete "${achievement.title}"?`}
            message="This cannot be undone."
          >
            Delete
          </ConfirmSubmitButton>
        </form>
      </div>
    </li>
  );
}

export default async function AdminAchievementsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;
  const [achievements, quizzes] = await Promise.all([
    apiFetch<Achievement[]>("/api/admin/achievements"),
    apiFetch<Quiz[]>("/api/content/quizzes"),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={GAMIFICATION_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Achievements</h1>
        <p className="mt-1 text-sm text-muted">
          One-off skill/quality badges: a perfect quiz score, passing a number of quizzes, or a purely
          admin-awarded recognition (no automatic trigger). Each carries a point value that feeds the
          leaderboard.
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <form
        action={createAchievementAction}
        className="flex flex-wrap items-end gap-3 rounded-md border border-border bg-surface p-4"
      >
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Title
          <input
            name="title"
            required
            placeholder="e.g. Perfect Score"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Trigger
          <select name="trigger_type" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="QUIZ_PERFECT_SCORE">Perfect quiz score</option>
            <option value="QUIZZES_PASSED_COUNT">Quizzes passed (threshold)</option>
            <option value="ADMIN_MANUAL">Admin-awarded only</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Threshold
          <input
            name="threshold"
            type="number"
            min={1}
            placeholder="e.g. 3"
            className="w-24 rounded-md border border-border bg-surface px-3 py-2"
          />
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
          <input id="new-achievement-icon-url" name="icon_url" type="hidden" />
          <FileUploadField targetInputId="new-achievement-icon-url" kind="ACHIEVEMENT_ICON" />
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
        Threshold applies only to Quizzes passed. Perfect quiz score matches any quiz (per-quiz targeting
        isn&apos;t available from this form -- use the API if you need to scope one to a specific quiz).
        {quizzes.length === 0 && " No quizzes exist yet."}
      </p>

      {achievements.length === 0 ? (
        <p className="text-sm text-muted">No achievements yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {achievements.map((achievement) => (
            <AchievementRow key={achievement.id} achievement={achievement} quizzes={quizzes} />
          ))}
        </ul>
      )}
    </main>
  );
}
