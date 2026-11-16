import { SubmitButton } from "@/components/ui/submit-button";
import { Course } from "@/lib/types";

type CuratedItem = { id: string; course_id: string; order: number; stage?: string | null; course: Course };

function MoveButtons({
  disableUp,
  disableDown,
  onUp,
  onDown,
}: {
  disableUp: boolean;
  disableDown: boolean;
  onUp: () => Promise<void>;
  onDown: () => Promise<void>;
}) {
  return (
    <div className="flex gap-1">
      <form action={onUp}>
        <SubmitButton
          disabled={disableUp}
          pendingLabel="…"
          className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-background disabled:opacity-30"
        >
          ↑
        </SubmitButton>
      </form>
      <form action={onDown}>
        <SubmitButton
          disabled={disableDown}
          pendingLabel="…"
          className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-background disabled:opacity-30"
        >
          ↓
        </SubmitButton>
      </form>
    </div>
  );
}

export function CuratedListItems({
  entityId,
  items,
  availableCourses,
  moveItemAction,
  removeItemAction,
  addItemAction,
  stageAction,
  stageHint,
  stagePlaceholder = "Stage label (optional)",
}: {
  entityId: string;
  items: CuratedItem[];
  availableCourses: Course[];
  moveItemAction: (
    entityId: string,
    items: CuratedItem[],
    itemId: string,
    direction: "up" | "down",
  ) => Promise<void>;
  removeItemAction: (entityId: string, itemId: string) => Promise<void>;
  addItemAction: (entityId: string, formData: FormData) => Promise<void>;
  /** Learning paths only: per-course roadmap stage label ("Stage 1 · Foundations"). */
  stageAction?: (entityId: string, itemId: string, formData: FormData) => Promise<void>;
  /** Overrides the learning-path help text above the list when stageAction is set. */
  stageHint?: string;
  stagePlaceholder?: string;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">Courses</h2>
      {stageAction && (
        <p className="text-xs text-muted">
          {stageHint ?? (
            <>
              Stage labels group the public roadmap: consecutive courses with the same label (e.g.
              &quot;Stage 1 · Foundations&quot;) appear under one heading. Leave blank for no heading.
            </>
          )}
        </p>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-muted">No courses added yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm"
            >
              <span className="min-w-0 flex-1">
                {item.course.title}{" "}
                <span className="text-xs text-muted">({item.course.status})</span>
              </span>
              {stageAction && (
                <form action={stageAction.bind(null, entityId, item.id)} className="flex items-center gap-1.5">
                  <input
                    name="stage"
                    defaultValue={item.stage ?? ""}
                    placeholder={stagePlaceholder}
                    aria-label={`Stage label for ${item.course.title}`}
                    maxLength={120}
                    className="w-56 rounded-md border border-border bg-surface px-2 py-1 text-xs"
                  />
                  <SubmitButton className="rounded-md border border-border px-2 py-1 text-xs hover:bg-background">
                    Save
                  </SubmitButton>
                </form>
              )}
              <div className="flex items-center gap-2">
                <MoveButtons
                  disableUp={index === 0}
                  disableDown={index === items.length - 1}
                  onUp={moveItemAction.bind(null, entityId, items, item.id, "up")}
                  onDown={moveItemAction.bind(null, entityId, items, item.id, "down")}
                />
                <form action={removeItemAction.bind(null, entityId, item.id)}>
                  <SubmitButton className="text-xs text-danger">Remove</SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      {availableCourses.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm text-muted">Add course</summary>
          <form
            action={addItemAction.bind(null, entityId)}
            className="mt-2 flex gap-2 text-sm"
          >
            <select
              name="course_id"
              required
              className="flex-1 rounded-md border border-border bg-surface px-3 py-2"
            >
              {availableCourses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title} ({course.status})
                </option>
              ))}
            </select>
            <SubmitButton className="rounded-md border border-border px-3 py-1 hover:bg-background">
              Add
            </SubmitButton>
          </form>
        </details>
      )}
    </section>
  );
}
