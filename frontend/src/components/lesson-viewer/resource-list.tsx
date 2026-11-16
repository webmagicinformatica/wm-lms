import { LessonResourceType, ReferenceDocumentPublic } from "@/lib/types";
import { DownloadIcon, ExternalLinkIcon } from "@/components/ui/icons";

type Resource = { id: string; title: string; type: LessonResourceType; url: string };

/** "PDF", "ZIP"… from a file URL's extension; "LINK" for links. */
function badge(resource: Resource) {
  if (resource.type !== "FILE") return "LINK";
  try {
    const ext = new URL(resource.url, "https://x.invalid").pathname.split(".").pop() ?? "";
    return /^[a-z0-9]{1,4}$/i.test(ext) ? ext.toUpperCase() : "FILE";
  } catch {
    return "FILE";
  }
}

const card = "flex items-center gap-3 rounded-[14px] border border-border bg-surface p-3.5 text-foreground";
const ext =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-foreground/5 text-[11px] font-bold text-muted";

/** Resources tab: the lesson's / lab's files and links plus the section's
 * reference documents (listed by title; they're opened from the course
 * page), as cards in an auto-fill grid. */
export function ResourceList({
  resources,
  sectionDocs = [],
}: {
  resources: Resource[];
  sectionDocs?: ReferenceDocumentPublic[];
}) {
  if (resources.length === 0 && sectionDocs.length === 0) {
    return <p className="text-sm text-muted">No resources for this lesson.</p>;
  }
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-3">
      {resources.map((resource) => (
        <li key={resource.id}>
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            download={resource.type === "FILE" ? true : undefined}
            className={`${card} transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
          >
            <span className={ext}>{badge(resource)}</span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm">{resource.title}</span>
              <span className="text-xs text-muted">{resource.type === "FILE" ? "Download" : "Opens in a new tab"}</span>
            </span>
            {resource.type === "FILE" ? (
              <DownloadIcon className="h-4 w-4 shrink-0" />
            ) : (
              <ExternalLinkIcon className="h-4 w-4 shrink-0" />
            )}
          </a>
        </li>
      ))}
      {sectionDocs.map((doc) => (
        <li key={doc.id} className={card}>
          <span className={ext}>{(doc.file_type || "DOC").slice(0, 4).toUpperCase()}</span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-sm">{doc.title}</span>
            <span className="text-xs text-muted">Section reference document</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
