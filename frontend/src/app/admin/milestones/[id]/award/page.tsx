import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Milestone, MilestoneAwardAdmin } from "@/lib/types";
import {
  awardMilestoneAction,
  reinstateMilestoneAwardAction,
  revokeMilestoneAwardAction,
} from "@/app/admin/milestones/actions";
import { SubmitButton } from "@/components/ui/submit-button";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

export default async function MilestoneAwardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;
  const [milestone, awards] = await Promise.all([
    apiFetch<Milestone>(`/api/admin/milestones/${id}`),
    apiFetch<MilestoneAwardAdmin[]>(`/api/admin/milestones/${id}/awards`),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div>
        <h1 className="text-xl font-semibold">Awards — {milestone.title}</h1>
        <p className="mt-1 text-sm text-muted">
          Manually award or revoke this milestone for a specific student, independent of the automatic
          trigger rule.
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <form
        action={awardMilestoneAction.bind(null, id)}
        className="flex flex-wrap items-end gap-3 rounded-md border border-border bg-surface p-4"
      >
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Student email
          <input
            name="email"
            type="email"
            required
            placeholder="student@example.com"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Award
        </SubmitButton>
      </form>

      {awards.length === 0 ? (
        <p className="text-sm text-muted">No awards yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
          {awards.map((award) => (
            <li key={award.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium text-foreground">{award.user_name}</p>
                <p className="text-xs text-muted">
                  {award.user_email} — {award.points_awarded} pts — {formatDate(award.awarded_at)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    award.status === "AWARDED"
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "bg-red-500/10 text-red-600 dark:text-red-400"
                  }`}
                >
                  {award.status}
                </span>
                {award.status === "AWARDED" ? (
                  <form action={revokeMilestoneAwardAction.bind(null, id, award.id)}>
                    <SubmitButton className="text-xs text-red-600">Revoke</SubmitButton>
                  </form>
                ) : (
                  <form action={reinstateMilestoneAwardAction.bind(null, id, award.id)}>
                    <SubmitButton className="text-xs text-accent">Reinstate</SubmitButton>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
