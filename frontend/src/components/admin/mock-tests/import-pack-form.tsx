"use client";

import { useRef, useState, useTransition } from "react";

import { importPackAction } from "@/app/admin/mock-tests/actions";
import type { ImportResult } from "@/lib/mock-admin";

/** Upload a question-bank JSON (docs/mock-tests.md). The server checks every
 * question first and writes nothing if any is invalid. */
export function ImportPackForm() {
  const ref = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <input ref={ref} type="file" accept=".json,application/json" className="min-w-0 max-w-full text-sm" aria-label="Question bank JSON file" />
        <button
          type="button"
          disabled={pending}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
          onClick={() => {
            const file = ref.current?.files?.[0];
            if (!file) {
              setError("Choose a .json file first.");
              return;
            }
            const fd = new FormData();
            fd.append("file", file);
            setError(null);
            setResult(null);
            start(async () => {
              const r = await importPackAction(fd);
              if (r.ok) setResult(r.data);
              else setError(r.error);
            });
          }}
        >
          {pending ? "Checking and importing…" : "Import"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {result && result.problems.length > 0 && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/5 p-3 text-sm">
          <p className="font-semibold text-red-700 dark:text-red-400">
            {result.problems.length} problem{result.problems.length === 1 ? "" : "s"} found. Nothing was imported.
          </p>
          <ul className="mt-2 max-h-60 list-disc overflow-y-auto pl-5 text-xs">
            {result.problems.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </div>
      )}
      {result && result.log.length > 0 && (
        <div className={`rounded-lg border p-3 text-sm ${result.ok ? "border-emerald-500/40 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
          <p className="font-semibold">{result.ok ? "Imported." : "Not imported."}</p>
          <ul className="mt-1 text-xs text-muted">
            {result.log.map((line) => <li key={line}>{line.trim()}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
