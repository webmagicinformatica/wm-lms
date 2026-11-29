"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { startAttemptAction } from "@/app/mock-tests/actions";

export function StartExamButton({
  examId,
  resumeAttemptId,
  retake,
}: {
  examId: string;
  resumeAttemptId: string | null;
  retake: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    if (resumeAttemptId) return router.push(`/mock-tests/attempt/${resumeAttemptId}`);
    setBusy(true);
    setError(null);
    const result = await startAttemptAction(examId);
    if (result.ok) router.push(`/mock-tests/attempt/${result.data.id}`);
    else {
      setError(result.error);
      setBusy(false);
    }
  }

  const label = resumeAttemptId ? "Resume exam" : retake ? "Retake exam" : "Start exam";
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-70"
      >
        {busy ? "Starting…" : label}
      </button>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
