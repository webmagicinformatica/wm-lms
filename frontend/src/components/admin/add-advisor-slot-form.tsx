"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createAdvisorSlotAction } from "@/app/admin/advisor/slots/actions";

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2 text-sm";
const DURATION_OPTIONS = [15, 30, 45, 60];

/** A client component (not a plain form action) for the same reason as
 * AddOfficeHourForm: a datetime-local input must be resolved to UTC in the
 * admin's own browser, not the server's timezone. Duration defaults to 15
 * minutes but is configurable per slot. */
export function AddAdvisorSlotForm() {
  const router = useRouter();
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState(15);
  const [advisorName, setAdvisorName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!start) return;
    setSaving(true);
    setError(null);
    try {
      await createAdvisorSlotAction(new Date(start).toISOString(), duration, advisorName.trim());
      setStart("");
      setAdvisorName("");
      router.refresh();
    } catch {
      setError("Couldn't create that slot -- check the time and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-end gap-3 rounded-md border border-border bg-surface p-4"
    >
      <label className="flex flex-col gap-1 text-sm">
        Start
        <input
          type="datetime-local"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          required
          className={fieldClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Duration
        <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={fieldClass}>
          {DURATION_OPTIONS.map((minutes) => (
            <option key={minutes} value={minutes}>
              {minutes} min
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Advisor (optional, internal label)
        <input
          type="text"
          value={advisorName}
          onChange={(e) => setAdvisorName(e.target.value)}
          placeholder="e.g. Priya — Admissions"
          className={fieldClass}
        />
      </label>
      <button
        type="submit"
        disabled={saving}
        className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
      >
        {saving ? "Adding..." : "Add slot"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </form>
  );
}
