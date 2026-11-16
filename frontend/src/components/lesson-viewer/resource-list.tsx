import { LessonResourceType, ReferenceDocumentPublic } from "@/lib/types";
import { DownloadIcon, ExternalLinkIcon, FileTextIcon } from "@/components/ui/icons";

type Resource = { id: string; title: string; type: LessonResourceType; url: string };

/** Downloadable files / links for a lesson or lab, plus the section's
 * reference documents (listed by title; they're opened from the course
 * page). Used inside the side-panel "Resources" tab. */
export function ResourceList({
  resources,
  sectionDocs = [],
}: {
  resources: Resource[];
  sectionDocs?: ReferenceDocumentPublic[];
}) {
  return (
    <div className="flex flex-col gap-4">
      {resources.length > 0 && (
        <ul className="grid grid-cols-1 gap-2 @lg:grid-cols-2">
          {resources.map((resource) => (
            <li key={resource.id}>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                download={resource.type === "FILE" ? true : undefined}
                className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface text-muted">
                  {resource.type === "FILE" ? (
                    <DownloadIcon className="h-4 w-4" />
                  ) : (
                    <ExternalLinkIcon className="h-4 w-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{resource.title}</span>
                  <span className="block text-xs text-muted">{resource.type === "FILE" ? "Download" : "Opens in a new tab"}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {sectionDocs.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Section reference documents</h3>
          <ul className="grid grid-cols-1 gap-2 @lg:grid-cols-2">
            {sectionDocs.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface text-muted">
                  <FileTextIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1 truncate">{doc.title}</span>
                {doc.file_type && (
                  <span className="shrink-0 text-xs font-semibold uppercase text-muted">{doc.file_type}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
