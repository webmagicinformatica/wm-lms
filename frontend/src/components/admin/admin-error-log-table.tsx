"use client";

import { useState, useTransition } from "react";

import { useToast } from "@/components/ui/toast";
import { clearErrorsAction } from "@/app/admin/errors/actions";
import { AppErrorLog } from "@/lib/types";

// Pins locale + timeZone explicitly to avoid a hydration mismatch (React
// error #418) -- see components/lesson-viewer/quiz-player.tsx's
// formatAttemptDate for the full explanation.
function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

const SOURCE_STYLES: Record<string, string> = {
  http: "bg-red-500/10 text-red-700 dark:text-red-400",
  backup_loop: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  slot_generation_loop: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  google_calendar: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  google_contacts: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  mail: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
};

export function AdminErrorLogTable({ errors: initialErrors }: { errors: AppErrorLog[] }) {
  const [errors, setErrors] = useState(initialErrors);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function clearErrors() {
    if (!window.confirm("Clear the entire error log? This cannot be undone.")) return;
    startTransition(async () => {
      const result = await clearErrorsAction();
      if (toast.fromResult(result, "Error log cleared.")) setErrors([]);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">The last 200 unhandled exceptions, across every source.</p>
        {errors.length > 0 && (
          <button
            type="button"
            disabled={isPending}
            onClick={clearErrors}
            className="rounded-md border border-border px-3 py-2 text-sm text-red-600 hover:bg-background disabled:opacity-50"
          >
            Clear log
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
