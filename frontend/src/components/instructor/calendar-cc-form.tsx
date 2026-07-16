"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { updateCalendarCcAction } from "@/app/instructor/office-hours/actions";

export function CalendarCcForm({
  calendarCcEmail,
  instructorId,
}: {
  calendarCcEmail: string | null;
  instructorId?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(calendarCcEmail ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateCalendarCcAction(value.trim(), instructorId);
      router.refresh();
    } catch {
      setError("Couldn't save that email -- try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3 rounded-md border border-border bg-surface p-4">
      <label className="flex flex-1 min-w-[240px] flex-col gap-1 text-sm">
        Calendar invite CC (optional)
        <input
          type="email"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. your.name@webmagicinformatica.com"
          className="rounded-md border border-border bg-background px-3 py-2"
        />
        <span className="text-xs text-muted">
          Added as an extra attendee on every Google Calendar invite for your office-hours bookings.
        </span>
      </label>
      <button
        type="submit"
        disabled={saving}
        className="rounded-md border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-background disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </form>
  );
}
