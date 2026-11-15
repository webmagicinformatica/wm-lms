"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { deleteBackupAction, runBackupAction } from "@/app/admin/backups/actions";
import { DbBackup } from "@/lib/types";
import { useToast } from "@/components/ui/toast";

// Pins locale + timeZone explicitly to avoid a hydration mismatch (React
// error #418) -- see components/lesson-viewer/quiz-player.tsx's
// formatAttemptDate for the full explanation.
function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

function formatSize(bytes: number | null): string {
  if (bytes === null) return "—";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const STATUS_STYLES: Record<DbBackup["status"], string> = {
  SUCCESS: "bg-green-500/10 text-green-700 dark:text-green-400",
  FAILED: "bg-red-500/10 text-red-700 dark:text-red-400",
  RUNNING: "bg-accent/10 text-accent",
};

const POLL_INTERVAL_MS = 3000;

export function AdminBackupsTable({ backups: serverBackups }: { backups: DbBackup[] }) {
  // Server data is the source of truth (refreshed by polling below); a
  // just-started backup is shown optimistically until the refreshed list
  // includes it, and deleted rows are hidden until the list drops them.
  const [optimistic, setOptimistic] = useState<DbBackup | null>(null);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const watchedId = useRef<string | null>(null);

  const backups = [
    ...(optimistic && !serverBackups.some((b) => b.id === optimistic.id) ? [optimistic] : []),
    ...serverBackups,
  ].filter((b) => !deletedIds.has(b.id));
  const hasRunning = backups.some((b) => b.status === "RUNNING");

  // "Run backup now" returns immediately and the dump runs as a backend
  // background task, so re-fetch the server data until nothing is RUNNING.
  useEffect(() => {
    if (!hasRunning) return;
    const timer = setInterval(() => router.refresh(), POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [hasRunning, router]);

  // Announce the outcome of the backup this admin started once it settles.
  useEffect(() => {
    const watched = serverBackups.find((b) => b.id === watchedId.current);
    if (!watched || watched.status === "RUNNING") return;
    watchedId.current = null;
    if (watched.status === "SUCCESS") toast.success("Backup finished and uploaded.");
    else toast.error(`Backup failed: ${watched.error_message ?? "unknown error"}`);
  }, [serverBackups, toast]);

  function runBackup() {
    startTransition(async () => {
      const result = await runBackupAction();
      if (toast.fromResult(result, "Backup started. This list updates when it finishes.")) {
        watchedId.current = result.data.id;
        setOptimistic(result.data);
        router.refresh();
      }
    });
  }

  function deleteBackup(backup: DbBackup) {
    if (!window.confirm("Delete this backup? The file will be permanently removed from storage.")) return;
    startTransition(async () => {
      const result = await deleteBackupAction(backup.id);
      if (toast.fromResult(result, "Backup deleted.")) {
        setDeletedIds((prev) => new Set(prev).add(backup.id));
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Backup history</h2>
        <button
          type="button"
          disabled={isPending || hasRunning}
          onClick={runBackup}
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
        >
          {isPending ? "Starting backup..." : hasRunning ? "Backup running..." : "Run backup now"}
        </button>
      </div>

      {backups.length === 0 ? (
        <p className="text-sm text-muted">No backups yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="p-3">Started</th>
                <th className="p-3">Trigger</th>
                <th className="p-3">Status</th>
                <th className="p-3">Size</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {backups.map((backup) => (
                <tr key={backup.id} className="border-b border-border last:border-b-0">
                  <td className="whitespace-nowrap p-3 text-muted">{formatDate(backup.started_at)}</td>
                  <td className="p-3 font-mono text-xs">{backup.trigger}</td>
                  <td className="p-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[backup.status]}`}
                      title={backup.error_message ?? undefined}
                    >
                      {backup.status}
                    </span>
                  </td>
                  <td className="p-3 text-muted">{formatSize(backup.size_bytes)}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-3 text-xs">
                      {backup.status === "SUCCESS" && (
                        <a
                          href={`/api/admin/backups/${backup.id}/download`}
                          className="text-accent hover:underline"
                        >
                          Download
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => deleteBackup(backup)}
                        className="text-red-600 hover:underline disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
