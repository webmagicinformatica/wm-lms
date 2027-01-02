import { SubmitButton } from "@/components/ui/submit-button";
import { formatMoney } from "@/lib/format-money";
import { LearningPathDetail } from "@/lib/types";

/** "Price" tab of a career track (CP-03): the whole path in one payment. */
export function PathPriceForm({
  path,
  updateAction,
}: {
  path: LearningPathDetail;
  updateAction: (formData: FormData) => Promise<void>;
}) {
  if (path.kind !== "CAREER_TRACK") {
    return (
      <p className="rounded-md border border-border bg-surface p-4 text-sm text-muted">
        Only career tracks can be sold as a whole. This is a technology path, so its courses are sold one at a time.
      </p>
    );
  }
  const open = path.items.filter((i) => i.course.status === "PUBLISHED");
  const total = open.reduce((sum, i) => sum + Number(i.course.price), 0);
  return (
    <form action={updateAction} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4">
      <label className="flex flex-col gap-1 text-sm">
        Price of the whole path (₹, paid once)
        <input
          name="price"
          type="number"
          min="1"
          step="0.01"
          inputMode="decimal"
          defaultValue={path.price ?? ""}
          placeholder="Leave empty to sell the courses one at a time only"
          className="w-full max-w-sm rounded-md border border-border bg-surface px-3 py-2"
        />
        <span className="text-xs text-muted">
          The {open.length} open courses cost {formatMoney(total)} one at a time.
        </span>
      </label>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-xs text-muted">
        <li>The buyer keeps every course on the path, and coming-soon ones open for them on publishing.</li>
        <li>What they already paid for courses on the path comes off the price.</li>
        <li>Courses you add later cost earlier buyers nothing extra while the price stays the same.</li>
        <li>Taking a course off the path doesn&apos;t take it away from people who bought it.</li>
        <li>Mock tests, jobs, the CV builder and mock interviews stay in Premium.</li>
      </ul>
      <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        Save
      </SubmitButton>
    </form>
  );
}
