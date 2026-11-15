"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  createAdvisorAvailabilityRuleAction,
  deleteAdvisorAvailabilityRuleAction,
  toggleAdvisorAvailabilityRuleAction,
} from "@/app/admin/advisor/slots/actions";
import { AdvisorAvailabilityRule } from "@/lib/types";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { TrashIcon } from "@/components/ui/icons";

const DAY_LABELS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DURATION_OPTIONS = [15, 30, 45, 60];
const fieldClass = "rounded-md border border-border bg-background px-3 py-2 text-sm";

/** Same local -> UTC day/time resolution as
 * components/instructor/availability-rules-manager.tsx -- see that file for
 * why this anchors to the next occurrence of the weekday rather than
 * converting a single instant. */
function localToUtc(dayOfWeekMon0: number, hhmm: string): { day: number; time: string } {
  const [h, m] = hhmm.split(":").map(Number);
  const now = new Date();
  const currentMon0 = (now.getDay() + 6) % 7;
  let diff = dayOfWeekMon0 - currentMon0;
  if (diff < 0) diff += 7;
  const local = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, h, m, 0, 0);
  return {
    day: (local.getUTCDay() + 6) % 7,
    time: `${String(local.getUTCHours()).padStart(2, "0")}:${String(local.getUTCMinutes()).padStart(2, "0")}`,
  };
}

function formatUtcTime(hhmmss: string) {
  const [h, m] = hhmmss.split(":");
  return `${h}:${m}`;
}

export function AdvisorAvailabilityRulesManager({ rules }: { rules: AdvisorAvailabilityRule[] }) {
  const router = useRouter();
  const [day, setDay] = useState(0);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");
  const [duration, setDuration] = useState(15);
  const [advisorName, setAdvisorName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const startUtc = localToUtc(day, start);
    const endUtc = localToUtc(day, end);
    if (startUtc.day !== endUtc.day || endUtc.time <= startUtc.time) {
      setError("This range isn't supported right at a timezone boundary — pick a range further from midnight.");
      setSaving(false);
      return;
    }
    try {
      await createAdvisorAvailabilityRuleAction(
        startUtc.day,
        startUtc.time,
        endUtc.time,
        duration,
        advisorName.trim(),
      );
      setAdvisorName("");
      router.refresh();
    } catch {
      setError("Couldn't create that rule — check the times and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(ruleId: string, isActive: boolean) {
    await toggleAdvisorAvailabilityRuleAction(ruleId, isActive);
    router.refresh();
  }

  return (
    <section className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Recurring availability</h2>
        <p className="text-xs text-muted">
          Define a weekly pattern and slots are generated automatically (up to 3 weeks ahead), on
          top of any one-off slots above.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Day
          <select value={day} onChange={(e) => setDay(Number(e.target.value))} className={fieldClass}>
            {DAY_LABELS.map((label, i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Start
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={fieldClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          End
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={fieldClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Slot length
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
          {saving ? "Adding..." : "Add rule"}
        </button>
        {error && <span className="text-xs text-red-600">{error}</span>}
      </form>

      {rules.length > 0 && (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
          {rules.map((rule) => (
            <li key={rule.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span className={rule.is_active ? "text-foreground" : "text-muted line-through"}>
                {DAY_LABELS[rule.day_of_week]} {formatUtcTime(rule.start_time)}–{formatUtcTime(rule.end_time)}{" "}
                UTC ({rule.slot_duration_minutes}-min slots)
                {rule.advisor_name ? ` — ${rule.advisor_name}` : ""}
              </span>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={rule.is_active}
                    onChange={(e) => handleToggle(rule.id, e.target.checked)}
                  />
                  Active
                </label>
                <form action={deleteAdvisorAvailabilityRuleAction.bind(null, rule.id)}>
                  <ConfirmSubmitButton
                    ariaLabel="Delete rule"
                    title={"Delete this availability rule?"}
                    message="This cannot be undone."
                    className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-red-500/10 hover:text-red-600"
                  >
                    <TrashIcon />
                  </ConfirmSubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
