"use client";

import { QuizAttemptAdmin } from "@/lib/types";
import type { SortDirection } from "@/lib/admin-list-params";
import { DownloadIcon } from "@/components/ui/icons";
import { SortableHeader } from "@/components/admin/sortable-header";
import {
  BULK_BUTTON_CLASS,
  BulkActionBar,
  RowCheckbox,
  SelectAllCheckbox,
  useRowSelection,
} from "@/components/admin/table-selection";

export function QuizModeBadge({ isPractice }: { isPractice: boolean }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        isPractice ? "bg-background text-muted" : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
      }`}
    >
      {isPractice ? "Practice" : "Exam"}
    </span>
  );
}

export function QuizResultBadge({ passed }: { passed: boolean }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        passed ? "bg-green-500/15 text-green-800 dark:text-green-300" : "bg-red-500/15 text-red-800 dark:text-red-300"
      }`}
    >
      {passed ? "Passed" : "Failed"}
    </span>
  );
}

function quizScoreLabel(attempt: QuizAttemptAdmin): string {
  return `${attempt.score} / ${attempt.total} (${Math.round((attempt.score / Math.max(attempt.total, 1)) * 100)}%)`;
}

export function AdminQuizAttemptsTable({
  attempts,
  sort,
  basePath,
  searchParams,
}: {
  attempts: QuizAttemptAdmin[];
  sort: { key: string; dir: SortDirection };
  basePath: string;
  searchParams: Record<string, string | undefined>;
}) {
  const selection = useRowSelection(attempts.map((a) => a.id));
  const headerProps = {
    activeKey: sort.key,
    activeDir: sort.dir,
    basePath,
    searchParams,
    className: "px-3 py-2 font-medium",
  };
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

      <div className="relative overflow-x-auto rounded-md border border-border bg-surface">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted">
              <th scope="col" className="w-8 py-2 pl-3">
                <SelectAllCheckbox
                  checked={selection.allSelected}
                  indeterminate={selection.someSelected}
                  onChange={selection.toggleAll}
                />
              </th>
              <SortableHeader label="Student" sortKey="student" defaultDir="asc" {...headerProps} />
              <SortableHeader label="Quiz" sortKey="quiz" defaultDir="asc" {...headerProps} />
              <SortableHeader label="Course" sortKey="course" defaultDir="asc" {...headerProps} />
              <th scope="col" className="px-3 py-2 font-medium">
                Mode
              </th>
              <SortableHeader label="Score" sortKey="score" {...headerProps} />
              <th scope="col" className="px-3 py-2 font-medium">
                Result
              </th>
              <SortableHeader label="Date" sortKey="date" {...headerProps} />
            </tr>
          </thead>
          <tbody>
            {attempts.map((attempt) => (
              <tr
                key={attempt.id}
                className={`border-b border-border align-top last:border-0 ${
                  selection.isSelected(attempt.id) ? "bg-accent/5" : ""
                }`}
              >
                <td className="py-2 pl-3">
                  <RowCheckbox
                    checked={selection.isSelected(attempt.id)}
                    onChange={() => selection.toggle(attempt.id)}
                    label={`Select ${attempt.user_name}'s attempt at ${attempt.quiz_title}`}
                  />
                </td>
                <td className="px-3 py-2">
                  <div className="font-medium">{attempt.user_name}</div>
                  <div className="text-xs text-muted">{attempt.user_email}</div>
                </td>
                <td className="px-3 py-2">{attempt.quiz_title}</td>
                <td className="px-3 py-2 text-muted">{attempt.course_title ?? "Standalone / preview"}</td>
                <td className="px-3 py-2">
                  <QuizModeBadge isPractice={attempt.is_practice} />
                </td>
                <td className="px-3 py-2 whitespace-nowrap">{quizScoreLabel(attempt)}</td>
                <td className="px-3 py-2">
                  <QuizResultBadge passed={attempt.passed} />
                </td>
                <td className="px-3 py-2 text-xs whitespace-nowrap text-muted">
                  {new Date(attempt.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
