import { deleteLessonResourceAction } from "@/app/instructor/content/actions";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { DownloadIcon, ExternalLinkIcon, TrashIcon } from "@/components/ui/icons";
import { LessonResource } from "@/lib/types";

const dangerIconBtn =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400";

export function LessonResourceList({
  lessonId,
  resources,
  returnTo,
}: {
  lessonId: string;
  resources: LessonResource[];
  /** Course-editor URL to come back to after deleting (see ReturnToInput). */
  returnTo?: string;
}) {
  if (resources.length === 0) {
    return <p className="text-sm text-muted">No resources added yet.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
      {resources.map((resource) => (
        <li key={resource.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-w-0 items-center gap-2 hover:text-accent"
          >
            {resource.type === "FILE" ? (
              <DownloadIcon className="h-4 w-4 shrink-0 text-muted" />
            ) : (
              <ExternalLinkIcon className="h-4 w-4 shrink-0 text-muted" />
            )}
            <span className="min-w-0 truncate">{resource.title}</span>
          </a>
          <form action={deleteLessonResourceAction.bind(null, lessonId, resource.id)}>
            {returnTo && <input type="hidden" name="return_to" value={returnTo} />}
            <ConfirmSubmitButton
              ariaLabel={`Delete resource ${resource.title}`}
              title={`Delete "${resource.title}"?`}
              message="The resource is removed for every student. This cannot be undone."
              pendingLabel="…"
              className={dangerIconBtn}
            >
              <TrashIcon />
            </ConfirmSubmitButton>
          </form>
        </li>
      ))}
    </ul>
  );
}
