"use client";

import { useMemo, useState } from "react";

import { AdvisorSlotPublic } from "@/lib/types";
import { ChevronLeftIcon, ChevronRightIcon, ClockIcon } from "@/components/ui/icons";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/** A lightweight month-grid date picker (no calendar library in this repo,
 * and a full grid is a small enough surface to hand-roll) -- pick a date
 * with open slots, then a time on that date. Everything is derived from
 * `slots`, whose starts_at are UTC instants; grouping/display both use the
 * visitor's own browser timezone via plain Date methods, same as the rest
 * of this booking flow. */
export function AdvisorSlotCalendar({
  slots,
  selectedSlotId,
  onSelectSlot,
}: {
  slots: AdvisorSlotPublic[];
  selectedSlotId: string | null;
  onSelectSlot: (slotId: string) => void;
}) {
  const slotsByDate = useMemo(() => {
    const map = new Map<string, AdvisorSlotPublic[]>();
    for (const slot of slots) {
      const key = dateKey(new Date(slot.starts_at));
      const list = map.get(key) ?? [];
      list.push(slot);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    }
    return map;
  }, [slots]);

  const today = startOfDay(new Date());
  const sortedDateKeys = useMemo(() => Array.from(slotsByDate.keys()).sort(), [slotsByDate]);
  const firstDate = slots.length > 0 ? startOfDay(new Date(slots[0].starts_at)) : today;

  const [viewMonth, setViewMonth] = useState(() => new Date(firstDate.getFullYear(), firstDate.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<Date | null>(() => {
    const first = sortedDateKeys[0];
    if (!first) return null;
    const [y, m, d] = first.split("-").map(Number);
    return new Date(y, m - 1, d);
  });

  const monthStart = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
  const monthEnd = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);
  const leadingBlanks = (monthStart.getDay() + 6) % 7; // Monday-first grid
  const daysInMonth = monthEnd.getDate();
  const cells: (Date | null)[] = [
    ...Array(leadingBlanks).fill(null),
    ...Array.from(
      { length: daysInMonth },
      (_, i) => new Date(viewMonth.getFullYear(), viewMonth.getMonth(), i + 1),
    ),
  ];

  const canGoPrev = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 0) >= today;
  const selectedKey = selectedDate ? dateKey(selectedDate) : null;
  const timesForSelectedDate = selectedKey ? slotsByDate.get(selectedKey) ?? [] : [];

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() =>
              canGoPrev && setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))
            }
            disabled={!canGoPrev}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted transition-colors hover:bg-background disabled:opacity-30"
            aria-label="Previous month"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold text-foreground">
            {MONTH_LABELS[viewMonth.getMonth()]} {viewMonth.getFullYear()}
          </span>
          <button
            type="button"
            onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted transition-colors hover:bg-background"
            aria-label="Next month"
          >
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">
          {WEEKDAY_LABELS.map((label) => (
            <span key={label} className="py-1 font-medium">
              {label}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((date, i) => {
            if (!date) return <span key={`blank-${i}`} />;
            const key = dateKey(date);
            const hasSlots = slotsByDate.has(key);
            const isPast = date < today;
            const isSelected = key === selectedKey;
            return (
              <button
                key={key}
                type="button"
                disabled={!hasSlots || isPast}
                onClick={() => setSelectedDate(date)}
                className={`flex h-9 items-center justify-center rounded-md text-sm transition-colors ${
                  isSelected
                    ? "bg-accent font-semibold text-accent-foreground"
                    : hasSlots && !isPast
                      ? "font-medium text-foreground hover:bg-accent/10"
                      : "text-muted/40"
                }`}
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-3 text-sm font-semibold text-foreground">
          {selectedDate
            ? selectedDate.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })
            : "Select a date"}
        </p>
        {timesForSelectedDate.length === 0 ? (
          <p className="text-sm text-muted">No times available on this date.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {timesForSelectedDate.map((slot) => (
              <button
                key={slot.id}
                type="button"
                onClick={() => onSelectSlot(slot.id)}
                className={`flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm transition-colors ${
                  selectedSlotId === slot.id
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border text-foreground hover:bg-background"
                }`}
              >
                <ClockIcon className="h-3.5 w-3.5" />
                {new Date(slot.starts_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
