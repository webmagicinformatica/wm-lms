"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { decideAction, loadCandidateAction } from "@/app/admin/job-feed/actions";
import type { FeedCandidate, FeedStatus } from "@/lib/job-feed";

const MODE: Record<string, string> = { REMOTE: "Remote", HYBRID: "Hybrid", ONSITE: "On-site" };

function scoreTone(score: number | null) {
  if (score === null) return "bg-background text-muted";
  if (score >= 75) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400";
  if (score >= 50) return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
  return "bg-red-500/10 text-red-700 dark:text-red-400";
}

function experience(c: FeedCandidate) {
  const { ai_experience_min: lo, ai_experience_max: hi } = c;
  if (lo === null && hi === null) return null;
  if (lo !== null && hi !== null) return `${lo}–${hi} yrs`;
  return lo !== null ? `${lo}+ yrs` : `up to ${hi} yrs`;
}

export function JobFeedQueue({ status, items }: { status: FeedStatus; items: FeedCandidate[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState<Record<string, string | null>>({});

  const canApprove = status !== "approved" && status !== "closed";
  const canReject = status !== "rejected" && status !== "closed";

  async function decide(ids: string[], action: "approve" | "reject" | "requeue") {
    if (!ids.length || busy) return;
    setBusy(true);
    setMessage("");
    const r = await decideAction(ids, action);
    setBusy(false);
    if (!r.ok) {
      setMessage(r.error);
      return;
    }
    const verb = action === "approve" ? "published" : action === "reject" ? "rejected" : "moved back";
    setMessage(`${r.data} ${r.data === 1 ? "role" : "roles"} ${verb}.`);
    setSelected(new Set());
    router.refresh();
  }

  async function toggleDetails(id: string) {
    if (id in open) {
      const next = { ...open };
      delete next[id];
      setOpen(next);
      return;
    }
    setOpen({ ...open, [id]: null });
    const r = await loadCandidateAction(id);
    setOpen((o) => ({ ...o, [id]: r.ok ? r.data.description || "<p>No description on the board.</p>" : `<p>${r.error}</p>` }));
  }

  if (items.length === 0) {
    return <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted">Nothing here right now.</p>;
  }

  const allIds = items.map((i) => i.id);
  const allSelected = selected.size === items.length;

  return (
    <div className="flex flex-col gap-3">
      {(canApprove || canReject) && (
        <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => setSelected(allSelected ? new Set() : new Set(allIds))}
              className="h-4 w-4"
            />
            Select all on this page
          </label>
          <span className="text-sm text-muted">{selected.size} selected</span>
          <div className="ml-auto flex flex-wrap gap-2">
            {canApprove && (
              <button
                type="button"
                disabled={busy || selected.size === 0}
                onClick={() => decide([...selected], "approve")}
                className="rounded-md bg-accent px-3 py-1.5 text-sm text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
              >
                Approve and publish
              </button>
            )}
            {canReject && (
              <button
                type="button"
                disabled={busy || selected.size === 0}
                onClick={() => decide([...selected], "reject")}
                className="rounded-md border border-border px-3 py-1.5 text-sm hover:border-red-500/60 disabled:opacity-50"
              >
                Reject
              </button>
            )}
          </div>
        </div>
      )}
      {message && <p role="status" className="text-sm text-foreground">{message}</p>}

      <ul className="flex flex-col gap-3">
        {items.map((c) => {
          const exp = experience(c);
          return (
            <li key={c.id} className="flex gap-3 rounded-xl border border-border bg-surface p-4">
              {(canApprove || canReject) && (
                <input
                  type="checkbox"
                  aria-label={`Select ${c.title}`}
                  checked={selected.has(c.id)}
                  onChange={() => {
                    const next = new Set(selected);
                    if (next.has(c.id)) next.delete(c.id);
                    else next.add(c.id);
                    setSelected(next);
                  }}
                  className="mt-1 h-4 w-4 shrink-0"
                />
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{c.title}</p>
                    <p className="text-sm text-muted">
                      {c.company_name} · {c.location || (c.is_remote ? "Remote" : "Location not stated")}
                      {c.ai_work_mode && ` · ${MODE[c.ai_work_mode] ?? c.ai_work_mode}`}
                      {exp && ` · ${exp}`}
                      {c.posted_at && ` · posted ${new Date(c.posted_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${scoreTone(c.ai_score)}`}>
                    {c.ai_score === null ? "Not reviewed" : `Fit ${c.ai_score}/100`}
                  </span>
                </div>
                {c.ai_summary && <p className="text-sm text-foreground">{c.ai_summary}</p>}
                {c.ai_reason && <p className="text-xs text-muted">AI: {c.ai_reason}</p>}
                {c.ai_error && <p className="text-xs text-red-600">AI couldn&apos;t review: {c.ai_error}</p>}
                {c.ai_skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {c.ai_skills.map((s) => (
                      <span key={s} className="rounded-full bg-background px-2 py-0.5 text-xs">{s}</span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <button type="button" onClick={() => toggleDetails(c.id)} className="font-medium text-accent hover:text-accent-hover">
                    {c.id in open ? "Hide description" : "Read description"}
                  </button>
                  <a href={c.apply_url} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:text-accent-hover">
                    Company posting ↗
                  </a>
                  {c.job_slug && (
                    <>
                      <Link href={`/jobs/${c.job_slug}`} className="font-medium text-accent hover:text-accent-hover">View on site</Link>
                      <Link href={`/admin/jobs/${c.job_id}/edit`} className="font-medium text-accent hover:text-accent-hover">Edit job</Link>
                    </>
                  )}
                  <span className="ml-auto flex gap-2">
                    {canApprove && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => decide([c.id], "approve")}
                        className="rounded-md bg-accent px-3 py-1.5 text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
                      >
                        Approve
                      </button>
                    )}
                    {canReject && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => decide([c.id], "reject")}
                        className="rounded-md border border-border px-3 py-1.5 hover:border-red-500/60 disabled:opacity-50"
                      >
                        {status === "approved" ? "Unpublish" : "Reject"}
                      </button>
                    )}
                  </span>
                </div>
                {c.id in open && (
                  <div className="max-h-96 overflow-y-auto rounded-lg border border-border bg-background p-3">
                    {open[c.id] === null ? (
                      <p className="text-sm text-muted">Loading…</p>
                    ) : (
                      // Sanitised on import by the backend (nh3 allow-list).
                      <div className="prose prose-sm max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: open[c.id]! }} />
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
