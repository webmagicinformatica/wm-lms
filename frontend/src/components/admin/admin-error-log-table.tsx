"use client";

import { useState, useTransition } from "react";

import { useToast } from "@/components/ui/toast";
import { clearErrorsAction, countErrorsBeforeAction } from "@/app/admin/errors/actions";
import { AppErrorLog } from "@/lib/types";

// Pins locale + timeZone explicitly to avoid a hydration mismatch (React
// error #418) -- see components/lesson-viewer/quiz-player.tsx's
// formatAttemptDate for the full explanation. India time, the same clock as
// "Clear errors before" and the alert emails.
function formatDate(iso: string): string {
  const when = new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
  return `${when} IST`;
}

/** "29 Nov 2026" for a YYYY-MM-DD date (no time zone shift). */
function formatDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "UTC" });
}

/** Start of an India calendar day, as the backend counts it. */
function istDayStart(day: string): number {
  return new Date(`${day}T00:00:00+05:30`).getTime();
}

const SOURCE_STYLES: Record<string, string> = {
  http: "bg-danger/10 text-danger",
  backup_loop: "bg-warning/10 text-warning",
  slot_generation_loop: "bg-warning/10 text-warning",
  google_calendar: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  google_contacts: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  mail: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
};

export function AdminErrorLogTable({ errors: initialErrors }: { errors: AppErrorLog[] }) {
  const [errors, setErrors] = useState(initialErrors);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();
  const [before, setBefore] = useState("");

  function clearErrors() {
    if (!window.confirm("Clear the entire error log? This cannot be undone.")) return;
    startTransition(async () => {
      const result = await clearErrorsAction();
      if (toast.fromResult(result, "Error log cleared.")) setErrors([]);
    });
  }

  function clearBefore(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!before) return;
    const day = formatDay(before);
    startTransition(async () => {
      const counted = await countErrorsBeforeAction(before);
      if (!toast.fromResult(counted)) return;
      if (counted.data === 0) {
        toast.info(`No errors were logged before ${day}.`);
        return;
      }
      const noun = counted.data === 1 ? "error" : "errors";
      if (!window.confirm(`Delete ${counted.data} ${noun} logged before ${day} (India time)? This cannot be undone.`)) {
        return;
      }
      const result = await clearErrorsAction(before);
      if (!result.ok) {
        toast.fromResult(result);
        return;
      }
      toast.success(`Deleted ${result.data} ${result.data === 1 ? "error" : "errors"} logged before ${day}.`);
      const cutoff = istDayStart(before);
      setErrors((rows) => rows.filter((row) => new Date(row.created_at).getTime() >= cutoff));
      setBefore("");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <form
          onSubmit={clearBefore}
          className="flex w-full items-center gap-2 text-sm sm:w-auto"
          aria-label="Clear old errors"
        >
          <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3">
            <span className="whitespace-nowrap text-muted">
              <span className="hidden sm:inline">Clear errors before</span>
              <span className="sm:hidden">Logged before</span>
            </span>
            <input
              type="date"
              required
              value={before}
              onChange={(e) => setBefore(e.target.value)}
              aria-label="Clear errors logged before this date (India time)"
              className="min-w-0 flex-1 bg-transparent text-foreground focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={isPending || !before}
            className="min-h-11 shrink-0 rounded-lg border border-border px-4 font-semibold text-danger hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
          >
            Clear
          </button>
        </form>
        {errors.length > 0 && (
          <button
            type="button"
            disabled={isPending}
            onClick={clearErrors}
            className="min-h-11 rounded-lg border border-border px-4 text-sm text-danger hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
          >
            Clear all
          </button>
        )}
      </div>

      {errors.length === 0 ? (
        <p className="text-sm text-muted">No errors recorded. Everything&apos;s running clean.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="p-3">Occurred</th>
                <th className="p-3">Source</th>
                <th className="p-3">Request</th>
                <th className="p-3">Error</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {errors.map((err) => (
                <ErrorRow key={err.id} error={err} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ErrorRow({ error }: { error: AppErrorLog }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr className="border-b border-border last:border-b-0">
        <td className="whitespace-nowrap p-3 text-muted">{formatDate(error.created_at)}</td>
        <td className="p-3">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              SOURCE_STYLES[error.source] ?? "bg-muted/10 text-muted"
            }`}
          >
            {error.source}
          </span>
        </td>
        <td className="p-3 font-mono text-xs">
          {error.method && error.path ? `${error.method} ${error.path}` : "—"}
        </td>
        <td className="p-3">
          <span className="font-mono text-xs text-foreground">{error.error_type}</span>
          <span className="ml-2 text-muted">{error.message}</span>
        </td>
        <td className="p-3">
          <button type="button" onClick={() => setExpanded((e) => !e)} className="text-xs text-accent hover:underline">
            {expanded ? "Hide" : "Traceback"}
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-border last:border-b-0">
          <td colSpan={5} className="bg-background p-3">
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap text-xs text-muted">{error.traceback}</pre>
          </td>
        </tr>
      )}
    </>
  );
}
