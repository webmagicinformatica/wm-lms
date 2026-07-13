import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ClassroomTestimonial } from "@/lib/types";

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

function TestimonialRow({
  testimonial,
  index,
  total,
  updateAction,
  removeAction,
  moveUp,
  moveDown,
}: {
  testimonial: ClassroomTestimonial;
  index: number;
  total: number;
  updateAction: (formData: FormData) => Promise<void>;
  removeAction: () => Promise<void>;
  moveUp: () => Promise<void>;
  moveDown: () => Promise<void>;
}) {
  const photoInputId = `testimonial-photo-${testimonial.id}`;

  return (
    <li className="flex flex-col gap-2 rounded-md border border-border p-3">
      <form action={updateAction} className="flex flex-col gap-2 text-sm">
        <div className="flex flex-wrap gap-2">
          <input
            name="author_name"
            defaultValue={testimonial.author_name}
            placeholder="Author name"
            required
            className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
          />
          <input
            name="author_title"
            defaultValue={testimonial.author_title ?? ""}
            placeholder="Title (optional)"
            className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
          />
          <input
            name="author_company"
            defaultValue={testimonial.author_company ?? ""}
            placeholder="Company (optional)"
            className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
          />
        </div>
        <textarea
          name="quote"
          defaultValue={testimonial.quote}
          placeholder="Quote"
          required
          rows={2}
          className="rounded-md border border-border bg-surface px-3 py-1.5"
        />
        <div className="flex flex-wrap items-center gap-2">
          <input
            id={photoInputId}
            name="photo_url"
            type="hidden"
            defaultValue={testimonial.photo_url ?? ""}
          />
          <FileUploadField targetInputId={photoInputId} kind="TESTIMONIAL_PHOTO" />
          <SubmitButton className="rounded-md border border-border px-3 py-1 text-xs hover:bg-background">
            Save
          </SubmitButton>
        </div>
      </form>
      <div className="flex items-center justify-between">
        <MoveButtons
          disableUp={index === 0}
          disableDown={index === total - 1}
          onUp={moveUp}
          onDown={moveDown}
        />
        <form action={removeAction}>
          <SubmitButton className="text-xs text-red-600">Remove</SubmitButton>
        </form>
      </div>
    </li>
  );
}

export function TestimonialList({
  entityId,
  items,
  moveItemAction,
  removeItemAction,
  updateItemAction,
  addItemAction,
}: {
  entityId: string;
  items: ClassroomTestimonial[];
  moveItemAction: (
    entityId: string,
    items: ClassroomTestimonial[],
    itemId: string,
    direction: "up" | "down",
  ) => Promise<void>;
  removeItemAction: (entityId: string, itemId: string) => Promise<void>;
  updateItemAction: (entityId: string, itemId: string, formData: FormData) => Promise<void>;
  addItemAction: (entityId: string, formData: FormData) => Promise<void>;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">Testimonials</h2>

      {items.length === 0 ? (
        <p className="text-sm text-muted">No testimonials added yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((testimonial, index) => (
            <TestimonialRow
              key={testimonial.id}
              testimonial={testimonial}
              index={index}
              total={items.length}
              updateAction={updateItemAction.bind(null, entityId, testimonial.id)}
              removeAction={removeItemAction.bind(null, entityId, testimonial.id)}
              moveUp={moveItemAction.bind(null, entityId, items, testimonial.id, "up")}
              moveDown={moveItemAction.bind(null, entityId, items, testimonial.id, "down")}
            />
          ))}
        </ul>
      )}

      <details>
        <summary className="cursor-pointer text-sm text-muted">Add testimonial</summary>
        <form action={addItemAction.bind(null, entityId)} className="mt-2 flex flex-col gap-2 text-sm">
          <div className="flex flex-wrap gap-2">
            <input
              name="author_name"
              placeholder="Author name"
              required
              className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
            />
            <input
              name="author_title"
              placeholder="Title (optional)"
              className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
            />
            <input
              name="author_company"
              placeholder="Company (optional)"
              className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-1.5"
            />
          </div>
          <textarea
            name="quote"
            placeholder="Quote"
            required
            rows={2}
            className="rounded-md border border-border bg-surface px-3 py-1.5"
          />
          <SubmitButton className="self-start rounded-md border border-border px-3 py-1 hover:bg-background">
            Add
          </SubmitButton>
        </form>
      </details>
    </section>
  );
}
