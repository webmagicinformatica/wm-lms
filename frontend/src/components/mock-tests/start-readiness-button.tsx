"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { startReadinessAction } from "@/app/mock-tests/actions";

/** Starts (or resumes) the free 15-question readiness check. */
export function StartReadinessButton({
  packId,
  resumeAttemptId = null,
  label = "Take the free readiness check",
  variant = "primary",
  className = "",
}: {
  packId: string;
  resumeAttemptId?: string | null;
  label?: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    if (resumeAttemptId) return router.push(`/mock-tests/check/${resumeAttemptId}`);
    setBusy(true);
    setError(null);
    const result = await startReadinessAction(packId);
    if (result.ok) router.push(`/mock-tests/check/${result.data.id}`);
    else {
      setError(result.error);
      setBusy(false);
    }
  }

  const look =
    variant === "primary"
      ? "bg-accent text-accent-foreground hover:bg-accent-hover"
      : "border border-accent/50 bg-accent/10 text-foreground hover:bg-accent/20";
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className={`inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold disabled:opacity-70 ${look}`}
      >
        {busy ? "Starting…" : resumeAttemptId ? "Resume your readiness check" : label}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
