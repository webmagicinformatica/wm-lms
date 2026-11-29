"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { runFeedAction } from "@/app/admin/job-feed/actions";

/** Starts a fetch in the background; the page refreshes itself a few times so
 * the new summary and counts appear when it finishes. */
export function RunFeedButton({ running, sourceId, label = "Fetch now" }: { running?: boolean; sourceId?: string; label?: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "error">(running ? "busy" : "idle");
  const [error, setError] = useState("");

  async function run() {
    setState("busy");
    const r = await runFeedAction(sourceId);
    if (!r.ok) {
      setState("error");
      setError(r.error);
      return;
    }
    for (const wait of [5000, 15000, 30000, 60000, 90000]) {
      await new Promise((res) => setTimeout(res, wait));
      router.refresh();
    }
    setState("idle");
  }

  return (
    <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
      <button
        type="button"
        onClick={run}
        disabled={state === "busy"}
        className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
      >
        {state === "busy" ? "Fetching… (page updates itself)" : label}
      </button>
      {state === "error" && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
