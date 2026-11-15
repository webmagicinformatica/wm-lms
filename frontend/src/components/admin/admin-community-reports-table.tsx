"use client";

import { useState, useTransition } from "react";

import { useToast } from "@/components/ui/toast";
import {
  bulkDismissCommunityReportsAction,
  bulkResolveCommunityReportsAction,
  dismissCommunityReportAction,
  removeCommunityPostAction,
  resolveCommunityReportAction,
} from "@/app/admin/community/actions";
import { CommunityReport, CommunityReportStatus } from "@/lib/types";

// Pins locale + timeZone explicitly to avoid a hydration mismatch (React
// error #418) between the server's and browser's default locale/timezone --
// see components/lesson-viewer/quiz-player.tsx's formatAttemptDate for the
// full explanation of why this matters in a client component.
function formatReportDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

export function AdminCommunityReportsTable({
  reports,
  status,
}: {
  reports: CommunityReport[];
  status: CommunityReportStatus;
}) {
  const isPendingView = status === "PENDING";
  const [isPending, startTransition] = useTransition();
  const [handled, setHandled] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const toast = useToast();

  const visible = reports.filter((r) => !handled.has(r.id));

  if (reports.length === 0) {
    return <p className="text-sm text-muted">No {status.toLowerCase()} reports.</p>;
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) => (prev.size === visible.length ? new Set() : new Set(visible.map((r) => r.id))));
  }

  function runBulk(action: (ids: string[]) => Promise<{ succeeded: number; failed: number }>, verb: string) {
    const ids = Array.from(selected);
    startTransition(async () => {
      try {
        const result = await action(ids);
        toast.fromBulk(result, verb, "report");
        if (result.failed === 0) setHandled((prev) => new Set([...prev, ...ids]));
        setSelected(new Set());
      } catch {
        toast.error(`${verb} failed. Please try again.`);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">

      {isPendingView && selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-accent/30 bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <button
            type="button"
            disabled={isPending}
            onClick={() => runBulk(bulkDismissCommunityReportsAction, "Dismissed")}
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Dismiss
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => runBulk(bulkResolveCommunityReportsAction, "Resolved")}
            className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
          >
            Mark resolved
          </button>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ml-auto text-muted hover:text-foreground"
          >
            Clear selection
          </button>
        </div>
      )}

      {isPendingView && visible.length > 0 && (
        <label className="flex w-fit items-center gap-2 text-xs text-muted">
          <input
            type="checkbox"
            checked={selected.size === visible.length}
            onChange={toggleAll}
            className="h-4 w-4 rounded border-border"
          />
          Select all
        </label>
      )}

      <ul className="flex flex-col gap-3">
        {reports.map((report) => {
          const isHandled = handled.has(report.id);
          return (
            <li
              key={report.id}
              className={`flex flex-col gap-2 rounded-lg border border-border bg-surface p-4 ${
                isHandled ? "opacity-50" : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span className="flex items-center gap-2">
                  {isPendingView && !isHandled && (
                    <input
                      type="checkbox"
                      checked={selected.has(report.id)}
                      onChange={() => toggleOne(report.id)}
                      className="h-4 w-4 rounded border-border"
                      aria-label="Select report"
                    />
                  )}
                  Reported by <span className="font-medium text-foreground">{report.reporter_name}</span> ·{" "}
                  {formatReportDate(report.created_at)}
                  {!isPendingView && report.resolved_at && (
                    <> · handled {formatReportDate(report.resolved_at)}</>
                  )}
                </span>
                <span className="rounded-full bg-accent/10 px-2 py-0.5 font-medium text-accent">
                  {report.post.scope}
                </span>
              </div>

              <p className="text-sm text-foreground">
                <span className="font-medium">Reason:</span> {report.reason}
              </p>

              <div className="rounded-md border border-dashed border-border bg-background p-3 text-sm">
                <div className="mb-1 text-xs text-muted">
                  Post by {report.post.author_name} ({report.post.author_role})
                  {report.post.is_removed && (
                    <span className="ml-2 rounded-full bg-red-500/10 px-2 py-0.5 text-red-600">Removed</span>
                  )}
                </div>
                <p className="whitespace-pre-wrap text-foreground">{report.post.body ?? "[removed]"}</p>
              </div>

              {isPendingView && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    disabled={isPending || isHandled}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await dismissCommunityReportAction(report.id);
                        if (toast.fromResult(result, "Report dismissed.")) {
                          setHandled((prev) => new Set(prev).add(report.id));
                        }
                      })
                    }
                    className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
                  >
                    Dismiss
                  </button>
                  <button
                    type="button"
                    disabled={isPending || isHandled}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await resolveCommunityReportAction(report.id);
                        if (toast.fromResult(result, "Report marked resolved.")) {
                          setHandled((prev) => new Set(prev).add(report.id));
                        }
                      })
                    }
                    className="rounded-md border border-border px-2.5 py-1 hover:bg-background disabled:opacity-50"
                  >
                    Mark resolved
                  </button>
                  {!report.post.is_removed && (
                    <button
                      type="button"
                      disabled={isPending || isHandled}
                      onClick={() => {
                        if (!window.confirm("Remove this post? Students will see it as removed.")) return;
                        startTransition(async () => {
                          const removed = await removeCommunityPostAction(report.post_id, "Reported content");
                          if (!toast.fromResult(removed)) return;
                          const resolved = await resolveCommunityReportAction(report.id);
                          if (toast.fromResult(resolved, "Post removed and report resolved.")) {
                            setHandled((prev) => new Set(prev).add(report.id));
                          }
                        });
                      }}
                      className="rounded-md border border-red-300 px-2.5 py-1 text-red-600 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      Remove post
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
