"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { setJobSavedAction } from "@/app/jobs/actions";
import { BookmarkIcon } from "@/components/ui/icons";

/** Bookmark toggle for a job row/detail page. Mirrors components/blog/save-button.tsx's
 * optimistic-update-with-rollback shape. */
export function SaveJobButton({
  jobId,
  initialSaved,
  isLoggedIn,
  variant = "icon",
}: {
  jobId: string;
  initialSaved: boolean;
  isLoggedIn: boolean;
  variant?: "icon" | "button";
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function toggle() {
    if (!isLoggedIn) {
      router.push("/login?next=/jobs");
      return;
    }
    const next = !saved;
    setPending(true);
    setSaved(next);
    try {
      await setJobSavedAction(jobId, next);
    } catch {
      setSaved(!next);
    } finally {
      setPending(false);
    }
  }

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-label={saved ? "Remove from saved jobs" : "Save this job"}
        className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
          saved
            ? "border-accent/30 bg-accent/10 text-accent"
            : "border-border text-foreground hover:bg-surface"
        }`}
      >
        <BookmarkIcon className="h-4 w-4" filled={saved} />
        {saved ? "Saved" : "Save job"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        toggle();
      }}
      disabled={pending}
      aria-label={saved ? "Remove from saved jobs" : "Save this job"}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
        saved
          ? "border-accent/30 bg-accent/10 text-accent"
          : "border-border text-muted hover:bg-background hover:text-foreground"
      }`}
    >
      <BookmarkIcon className="h-4 w-4" filled={saved} />
    </button>
  );
}
