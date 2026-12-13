import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { CARD } from "@/components/admin/course-studio/ui";
import { ProposalChip } from "@/components/admin/path-ai/parts";
import { StartWithAiForm } from "@/components/admin/path-ai/start-with-ai-form";
import { ChevronRightIcon } from "@/components/ui/icons";
import { formatDate } from "@/lib/course-studio";
import { KIND_META, reviewHref, type PathKind, type Proposal } from "@/lib/path-ai";

/**
 * New learning path / New certification with the studio on: "Start with AI"
 * next to the existing blank form (passed in as children), plus AI drafts
 * still waiting for review.
 */
export function NewWithAiLayout({
  kind,
  drafts,
  children,
}: {
  kind: PathKind;
  drafts: Proposal[];
  children: React.ReactNode;
}) {
  const meta = KIND_META[kind];
  const open = drafts.filter(
    (p) => p.action === "build" && (p.status === "queued" || p.status === "running" || p.status === "ready"),
  );

  return (
    <AdminPage
      title={`New ${meta.noun}`}
      description={
        <Link href={meta.adminBase} className="inline-flex min-h-10 items-center text-accent hover:text-accent-hover sm:min-h-0">
          ← All {kind === "path" ? "learning paths" : "certifications"}
        </Link>
      }
    >
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <StartWithAiForm kind={kind} />
        <section aria-labelledby="blank-title" className={`${CARD} flex min-w-0 flex-col gap-3`}>
          <div>
            <h2 id="blank-title" className="text-base font-semibold">
              Or start blank
            </h2>
            <p className="text-sm text-muted">Give it a title and add the courses and copy yourself.</p>
          </div>
          {children}
        </section>
      </div>

      {open.length > 0 && (
        <section aria-labelledby="drafts-title" className="flex min-w-0 flex-col gap-3">
          <h2 id="drafts-title" className="text-lg font-semibold">
            AI drafts waiting for review
          </h2>
          <ul className="flex flex-col gap-2">
            {open.map((p) => (
              <li key={p.id}>
                <Link
                  href={reviewHref(kind, p.id)}
                  className={`${CARD} group flex items-center gap-3 transition-colors hover:border-accent/60`}
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 break-words font-semibold">{p.goal ?? "Untitled goal"}</span>
                      <ProposalChip proposal={p} />
                    </span>
                    <span className="text-xs text-muted">Started {formatDate(p.created_at, true)}</span>
                  </span>
                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted group-hover:text-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AdminPage>
  );
}
