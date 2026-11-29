"use client";

import { useState } from "react";

import { saveFeedSettingsAction } from "@/app/admin/job-feed/actions";
import type { FeedSettings } from "@/lib/job-feed";

const area = "min-h-48 w-full rounded-md border border-border bg-background p-3 font-mono text-sm";

export function JobFeedSettingsForm({ initial }: { initial: FeedSettings }) {
  const [enabled, setEnabled] = useState(initial.enabled);
  const [keywords, setKeywords] = useState(initial.title_keywords);
  const [locations, setLocations] = useState(initial.locations);
  const [remote, setRemote] = useState(initial.include_remote);
  const [cap, setCap] = useState(initial.ai_daily_cap);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await saveFeedSettingsAction({
      enabled,
      title_keywords: keywords,
      locations,
      include_remote: remote,
      ai_daily_cap: cap,
    });
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error });
  }

  return (
    <form onSubmit={save} className="flex max-w-3xl flex-col gap-5">
      <label className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="mt-1 h-4 w-4" />
        <span>
          <span className="font-medium">Fetch every morning</span>
          <span className="block text-sm text-muted">Once a day after 6 am India time. &quot;Fetch now&quot; works even when this is off.</span>
        </span>
      </label>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="feed-kw" className="font-medium">Title keywords</label>
          <p className="text-sm text-muted">
            One per line. A title must contain one of them as a whole word. Start a line with <code>-</code> to drop titles
            with that word (e.g. <code>-sales</code>).
          </p>
          <textarea id="feed-kw" value={keywords} onChange={(e) => setKeywords(e.target.value)} className={area} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="feed-loc" className="font-medium">Locations</label>
          <p className="text-sm text-muted">One per line. The role&apos;s location must contain one of them, or be remote (below).</p>
          <textarea id="feed-loc" value={locations} onChange={(e) => setLocations(e.target.value)} className={area} />
        </div>
      </div>

      <label className="flex items-start gap-3">
        <input type="checkbox" checked={remote} onChange={(e) => setRemote(e.target.checked)} className="mt-1 h-4 w-4" />
        <span>
          <span className="font-medium">Include remote roles</span>
          <span className="block text-sm text-muted">
            Remote roles tied to another region (&quot;Remote – US&quot;, &quot;EMEA&quot;) are skipped; the AI then checks the rest are open to India.
          </span>
        </span>
      </label>

      <div className="flex flex-col gap-1">
        <label htmlFor="feed-cap" className="font-medium">AI reviews per day</label>
        <p className="text-sm text-muted">
          Keeps AI spend predictable (each review is one short AI call, well under ₹1 on gpt-4.1-mini). Roles over the cap
          wait for the next day. Reviewed today: {initial.reviewed_today}.
        </p>
        <input
          id="feed-cap"
          type="number"
          min={0}
          max={1000}
          value={cap}
          onChange={(e) => setCap(Number(e.target.value))}
          className="min-h-10 w-32 rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy} className="rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:bg-accent-hover disabled:opacity-50">
          {busy ? "Saving…" : "Save"}
        </button>
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
