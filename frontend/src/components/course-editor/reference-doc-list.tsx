import Link from "next/link";

import { deleteReferenceDocAction } from "@/app/instructor/courses/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { PencilIcon, TrashIcon } from "@/components/ui/icons";
import { AttachedReferenceDoc } from "@/lib/types";

const dangerIconBtn =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400";
const editIconLink =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-accent/10 hover:text-accent";

/**
 * Shows only reference docs not tied to a section. New docs are always
 * created via a section's "Add content" control now, so this list is a
 * leftover/cleanup view rather than the primary way to add one.
 */
export function ReferenceDocList({ courseId, docs }: { courseId: string; docs: AttachedReferenceDoc[] }) {
  const unassigned = docs.filter((doc) => !doc.section_id);
  if (unassigned.length === 0) return null;

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
      <h2 className="text-lg font-semibold">Documents not assigned to a section</h2>
      <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
        {unassigned.map((doc) => (
          <li key={doc.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-background/60">
            <span className="min-w-0 truncate">
              {doc.title} <span className="text-xs text-muted">({doc.file_type})</span>
            </span>
            <div className="flex items-center gap-0.5">
              <Link href={`/instructor/content/reference-docs/${doc.id}/edit`} aria-label="Edit document" className={editIconLink}>
                <PencilIcon />
              </Link>
              <form action={deleteReferenceDocAction.bind(null, courseId, doc.id)}>
                <SubmitButton ariaLabel="Delete document" className={dangerIconBtn}>
                  <TrashIcon />
                </SubmitButton>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
