"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { createOfficeHourSlotAction } from "@/app/instructor/office-hours/actions";

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2 text-sm";
const DURATION_OPTIONS = [15, 30, 45, 60];

/** A client component (not a plain form action) because a datetime-local
 * input is a timezone-less string -- `new Date(value)` must run in the
 * instructor's own browser to resolve to the right UTC instant. Doing that
 * conversion server-side would silently use the server's timezone instead.
 * Duration defaults to 15 minutes but is configurable per slot. */
export function AddOfficeHourForm({ instructorId }: { instructorId?: string } = {}) {
  const router = useRouter();
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState(15);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!start) return;
    setSaving(true);
    setError(null);
    try {
      await createOfficeHourSlotAction(new Date(start).toISOString(), duration, instructorId);
      setStart("");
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
