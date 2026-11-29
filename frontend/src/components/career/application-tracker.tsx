"use client";

import Link from "next/link";
import { useState } from "react";

import { removeApplicationAction, setAlertsAction, setApplicationAction } from "@/app/student/applications/actions";
import { APP_STATUS, type Application, type Applications, type AppStatus } from "@/lib/career-tools";

function Row({ app, onChange, onRemove }: { app: Application; onChange: (a: Application) => void; onRemove: () => void }) {
  const [notes, setNotes] = useState(app.notes ?? "");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  async function update(status: AppStatus, newNotes?: string) {
    setError("");
    const r = await setApplicationAction(app.job_id, status, newNotes);
    if (!r.ok) return setError(r.error);
    onChange({ ...app, status, notes: newNotes ?? app.notes });
  }

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Link href={`/jobs/${app.job_slug}`} className="font-semibold text-foreground hover:text-accent">{app.job_title}</Link>
          <p className="text-sm text-muted">
            {app.company_name}
            {app.location && ` · ${app.location}`}
            {!app.job_open && " · no longer listed"}
          </p>
        </div>
        <label className="sr-only" htmlFor={`st-${app.job_id}`}>Status</label>
        <select
          id={`st-${app.job_id}`}
          value={app.status}
          onChange={(e) => update(e.target.value as AppStatus)}
          className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm"
        >
          {APP_STATUS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      </div>
      {editing ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`n-${app.job_id}`} className="sr-only">Notes</label>
          <textarea
            id={`n-${app.job_id}`}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            maxLength={4000}
            placeholder="Referral, recruiter name, interview date, salary discussed…"
            className="w-full rounded-lg border border-border bg-background p-2 text-base sm:text-sm"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                await update(app.status, notes);
                setEditing(false);
              }}
              className="rounded-lg bg-accent px-3 py-1.5 text-sm text-accent-foreground hover:bg-accent-hover"
            >
              Save notes
            </button>
            <button type="button" onClick={() => setEditing(false)} className="rounded-lg border border-border px-3 py-1.5 text-sm">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        app.notes && <p className="whitespace-pre-line text-sm text-foreground">{app.notes}</p>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className="text-accent hover:text-accent-hover">
            {app.notes ? "Edit notes" : "Add notes"}
          </button>
        )}
        {app.job_open && (
          <Link href={`/jobs/${app.job_slug}/readiness`} className="text-accent hover:text-accent-hover">
            CV check, cover letter &amp; interview prep
          </Link>
        )}
        <button
          type="button"
          onClick={async () => {
            const r = await removeApplicationAction(app.job_id);
            if (r.ok) onRemove();
            else setError(r.error);
          }}
          className="text-muted hover:text-red-600"
        >
          Remove
        </button>
        {app.applied_at && (
          <span className="text-muted">Applied {new Date(app.applied_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </li>
  );
}

export function ApplicationTracker({ initial }: { initial: Applications }) {
  const [items, setItems] = useState(initial.items);
  const [alerts, setAlerts] = useState(initial.alerts_enabled);
  const [filter, setFilter] = useState<AppStatus | "ALL">("ALL");
  const counts = Object.fromEntries(APP_STATUS.map((s) => [s.key, items.filter((i) => i.status === s.key).length]));
  const shown = filter === "ALL" ? items : items.filter((i) => i.status === filter);

  return (
    <div className="flex flex-col gap-5">
      <label className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
        <input
          type="checkbox"
          checked={alerts}
          onChange={async (e) => {
            const next = e.target.checked;
            setAlerts(next);
            const r = await setAlertsAction(next);
            if (!r.ok) setAlerts(!next);
          }}
          className="mt-1 h-4 w-4"
        />
        <span>
          <span className="font-medium">Weekly job alerts</span>
          <span className="block text-sm text-muted">
            Every Monday morning, an email with the new jobs that match your skills and target roles.
          </span>
        </span>
      </label>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {APP_STATUS.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setFilter(filter === s.key ? "ALL" : s.key)}
            aria-pressed={filter === s.key}
            className={`rounded-xl border p-3 text-left ${filter === s.key ? "border-accent" : "border-border"} bg-surface`}
          >
            <p className="text-2xl font-bold tabular-nums">{counts[s.key]}</p>
            <p className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${s.tone}`}>{s.label}</p>
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted">
          Nothing tracked yet. Save a job on the <Link href="/jobs" className="text-accent hover:text-accent-hover">Jobs page</Link>, or set
          its status on the job&apos;s &quot;Am I eligible?&quot; page, and it appears here.
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((app) => (
            <Row
              key={app.job_id}
              app={app}
              onChange={(a) => setItems((list) => list.map((x) => (x.job_id === a.job_id ? a : x)))}
              onRemove={() => setItems((list) => list.filter((x) => x.job_id !== app.job_id))}
            />
          ))}
          {shown.length === 0 && <p className="text-sm text-muted">No applications with this status.</p>}
        </ul>
      )}
    </div>
  );
}
