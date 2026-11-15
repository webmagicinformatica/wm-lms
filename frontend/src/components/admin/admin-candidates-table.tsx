"use client";

import { CandidateProfile } from "@/lib/types";
import type { SortDirection } from "@/lib/admin-list-params";
import { DownloadIcon } from "@/components/ui/icons";
import { TagChips } from "@/components/ui/tag-chips";
import { SortableHeader } from "@/components/admin/sortable-header";
import {
  BULK_BUTTON_CLASS,
  BulkActionBar,
  RowCheckbox,
  SelectAllCheckbox,
  useRowSelection,
} from "@/components/admin/table-selection";

export function AdminCandidatesTable({
  candidates,
  sort,
  basePath,
  searchParams,
}: {
  candidates: CandidateProfile[];
  sort: { key: string; dir: SortDirection };
  basePath: string;
  searchParams: Record<string, string | undefined>;
}) {
  const selection = useRowSelection(candidates.map((c) => c.id));
  const headerProps = { activeKey: sort.key, activeDir: sort.dir, basePath, searchParams, className: "py-2 pr-3" };
  const exportSelectedHref = `${basePath}/export?${selection.selectedIds
    .map((id) => `ids=${encodeURIComponent(id)}`)
    .join("&")}`;

  return (
    <div className="flex flex-col gap-2">
      <BulkActionBar count={selection.count} onClear={selection.clear}>
        <a href={exportSelectedHref} download className={BULK_BUTTON_CLASS}>
          <DownloadIcon className="h-4 w-4" />
          Export selected
        </a>
      </BulkActionBar>

      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="w-8 py-2 pr-3">
                <SelectAllCheckbox
                  checked={selection.allSelected}
                  indeterminate={selection.someSelected}
                  onChange={selection.toggleAll}
                />
              </th>
              <SortableHeader label="Student" sortKey="name" defaultDir="asc" {...headerProps} />
              <th scope="col" className="py-2 pr-3">Headline</th>
              <th scope="col" className="py-2 pr-3">Skills</th>
              <th scope="col" className="py-2 pr-3">CV</th>
              <th scope="col" className="py-2 pr-3">Premium</th>
              <SortableHeader label="Updated" sortKey="updated" {...headerProps} />
            </tr>
          </thead>
          <tbody>
            {candidates.map((candidate) => (
              <tr
                key={candidate.id}
                className={`border-b border-border align-top ${selection.isSelected(candidate.id) ? "bg-accent/5" : ""}`}
              >
                <td className="py-2 pr-3">
                  <RowCheckbox
                    checked={selection.isSelected(candidate.id)}
                    onChange={() => selection.toggle(candidate.id)}
                    label={`Select ${candidate.student_name}`}
                  />
                </td>
                <td className="py-2 pr-3">
                  <div className="font-medium">{candidate.student_name}</div>
                  <div className="text-xs text-muted">{candidate.student_email}</div>
                </td>
                <td className="py-2 pr-3">{candidate.headline ?? "—"}</td>
                <td className="py-2 pr-3">
                  <TagChips tags={candidate.skills} />
                </td>
                <td className="py-2 pr-3">
                  {candidate.resume_url ? (
                    <a
                      href={candidate.resume_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium underline-offset-2 hover:underline"
                    >
                      View CV<span className="sr-only"> for {candidate.student_name} (opens in a new tab)</span>
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2 pr-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      candidate.has_premium_access
                        ? "bg-green-500/15 text-green-800 dark:text-green-300"
                        : "bg-background text-muted"
                    }`}
                  >
                    {candidate.has_premium_access ? "Active" : "Lapsed"}
                  </span>
                </td>
                <td className="py-2 pr-3 text-xs whitespace-nowrap text-muted">
                  {new Date(candidate.updated_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
