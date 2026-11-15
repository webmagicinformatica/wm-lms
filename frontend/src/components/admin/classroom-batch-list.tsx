import {
  createClassroomBatchAction,
  deleteClassroomBatchAction,
  updateClassroomBatchStatusAction,
} from "@/app/admin/classrooms/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { ClassroomBatch } from "@/lib/types";

export function ClassroomBatchList({
  classroomId,
  batches,
}: {
  classroomId: string;
  batches: ClassroomBatch[];
}) {
  return (
    <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">Batches</h2>

      <ul className="flex flex-col gap-2">
        {batches.map((batch) => (
          <li
            key={batch.id}
            className="flex flex-col gap-2 rounded-md border border-border px-3 py-2 text-sm"
          >
            <div className="flex items-center justify-between">
              <span>
                {batch.title}{" "}
                <span className="text-xs text-muted">
                  ({batch.delivery_mode}, starts {new Date(batch.start_date).toLocaleDateString()})
                </span>
              </span>
              <form action={deleteClassroomBatchAction.bind(null, classroomId, batch.id)}>
                <ConfirmSubmitButton
                  className="text-xs text-red-600"
                  title={`Delete batch "${batch.title}"?`}
                  message="This cannot be undone."
                >
                  Delete
                </ConfirmSubmitButton>
              </form>
            </div>
            {batch.location && <p className="text-xs text-muted">📍 {batch.location}</p>}
            <div className="flex items-center gap-2 text-xs">
              <span>Status:</span>
              {(["SCHEDULED", "ONGOING", "COMPLETED", "CANCELLED"] as const).map((s) => (
                <form key={s} action={updateClassroomBatchStatusAction.bind(null, classroomId, batch.id, s)}>
                  <SubmitButton
                    disabled={batch.status === s}
                    pendingLabel="…"
                    className={`rounded-md border border-border px-2 py-0.5 ${
                      batch.status === s ? "bg-accent text-accent-foreground" : "hover:bg-background"
                    }`}
                  >
                    {s}
                  </SubmitButton>
                </form>
              ))}
            </div>
          </li>
        ))}
      </ul>

      <details>
        <summary className="cursor-pointer text-sm text-muted">Add batch</summary>
        <form
          action={createClassroomBatchAction.bind(null, classroomId)}
          className="mt-2 flex flex-col gap-2 text-sm"
        >
          <input
            name="title"
            placeholder="Batch title (e.g. AWS Training Online - August)"
            required
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
          <select name="delivery_mode" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="ONLINE">Online</option>
            <option value="OFFLINE">Offline</option>
          </select>
          <label className="flex flex-col gap-1">
            Start date
            <input
              name="start_date"
              type="datetime-local"
              required
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <input
            name="location"
            placeholder="Location (required if offline)"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
          <input
            name="max_seats"
            type="number"
            placeholder="Max seats (optional)"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
          <SubmitButton className="self-start rounded-md border border-border px-3 py-1 hover:bg-background">
            Add batch
          </SubmitButton>
        </form>
      </details>
    </section>
  );
}
