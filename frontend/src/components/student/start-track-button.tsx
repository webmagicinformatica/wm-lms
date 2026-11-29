"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { setTrackStartedAction } from "@/app/student/my-courses/tracks/actions";
import type { TrackApiKind } from "@/lib/student-tracks";
import { CheckCircleIcon } from "@/components/ui/icons";

/**
 * "Start this track" / "On your tracks · Leave". A learning path, career track
 * or certification track only appears under the learner's tracks after they
 * start it here. `signInHref` replaces the button for signed-out visitors.
 */
export function StartTrackButton({
  kind,
  slug,
  started: initial,
  signInHref,
  size = "md",
  showLeave = true,
}: {
  kind: TrackApiKind;
  slug: string;
  started: boolean;
  signInHref?: string;
  size?: "sm" | "md";
  showLeave?: boolean;
}) {
  const router = useRouter();
  const [started, setStarted] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pad = size === "sm" ? "min-h-9 px-3 text-xs" : "min-h-11 px-4 text-sm";

  if (signInHref) {
    return (
      <Link href={signInHref} className={`inline-flex items-center rounded-lg bg-accent font-semibold text-accent-foreground hover:bg-accent-hover ${pad}`}>
        Sign in to start this track
      </Link>
    );
  }

  async function toggle(next: boolean) {
    setBusy(true);
    setError("");
    const r = await setTrackStartedAction(kind, slug, next);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setStarted(r.started);
    router.refresh();
  }

  return (
    <div className="flex flex-col items-start gap-1">
      {started ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 font-semibold text-emerald-700 dark:text-emerald-400 ${pad}`}>
            <CheckCircleIcon className="h-4 w-4" /> On your tracks
          </span>
          {showLeave && (
            <button type="button" disabled={busy} onClick={() => toggle(false)} className="text-xs text-muted hover:text-foreground disabled:opacity-50">
              {busy ? "Updating…" : "Leave track"}
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => toggle(true)}
          className={`inline-flex items-center rounded-lg bg-accent font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60 ${pad}`}
        >
          {busy ? "Starting…" : "Start this track"}
        </button>
      )}
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
