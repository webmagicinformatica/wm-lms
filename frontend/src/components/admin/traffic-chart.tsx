"use client";

import { useState } from "react";

export type TrafficChartDay = { day: string; people: number; bots: number };

/**
 * Visitors per day as stacked bars, people at the base and bots on top
 * (TR-03). Colours are the dataviz default slots 1 (blue) and 2 (orange),
 * validated on this site's light and dark surfaces; light-mode orange is
 * under 3:1, so the legend and the per-day table carry identity too.
 * `show` follows the page filter: one series, or both stacked.
 */
export function TrafficChart({ days, show }: { days: TrafficChartDay[]; show: "people" | "bots" | "all" }) {
  const [hover, setHover] = useState<number | null>(null);
  const value = (d: TrafficChartDay) => (show === "people" ? d.people : show === "bots" ? d.bots : d.people + d.bots);
  const max = Math.max(1, ...days.map(value));
  const nice = niceMax(max);
  const label = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  // At most five date labels, so they never collide on a phone.
  const every = Math.max(1, Math.ceil(days.length / 5));
  const active = hover === null ? null : days[hover];

  return (
    <div className="traffic-viz flex min-w-0 flex-col gap-3">
      <style>{`
        .traffic-viz { --series-people: #257de0; --series-bots: #f47230; }
        [data-theme="dark"] .traffic-viz { --series-people: #338ced; --series-bots: #e76624; }
      `}</style>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted" aria-hidden="true">
        {show !== "bots" && (
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: "var(--series-people)" }} />
            People
          </span>
        )}
        {show !== "people" && (
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: "var(--series-bots)" }} />
            Bots
          </span>
        )}
        <span className="ml-auto min-h-4 text-foreground" aria-live="polite">
          {active
            ? `${label(active.day)}: ${show !== "bots" ? `${active.people.toLocaleString("en-IN")} people` : ""}${
                show === "all" ? " · " : ""
              }${show !== "people" ? `${active.bots.toLocaleString("en-IN")} bots` : ""}`
            : ""}
        </span>
      </div>

      <div className="relative mt-2 h-48 sm:h-56" role="img" aria-label="Visitors per day; the table below lists each day">
        {/* Recessive grid: zero, half and top, labelled on the left. */}
        {[0, 0.5, 1].map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 flex items-center gap-2" style={{ bottom: `${f * 100}%` }}>
            <span className="w-8 shrink-0 -translate-y-1/2 text-right text-[10px] leading-none text-muted">
              {Math.round(nice * f).toLocaleString("en-IN")}
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
        ))}
        <div className="absolute inset-y-0 left-10 right-0 flex items-end gap-[2px]">
          {days.map((d, i) => {
            const people = show === "bots" ? 0 : d.people;
            const bots = show === "people" ? 0 : d.bots;
            return (
              <button
                key={d.day}
                type="button"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className={`group flex h-full min-w-0 flex-1 flex-col justify-end rounded-sm focus-visible:outline-2 focus-visible:outline-accent ${
                  hover === i ? "bg-foreground/5" : ""
                }`}
                aria-label={`${label(d.day)}: ${d.people} people, ${d.bots} bots`}
              >
                <span className="flex w-full flex-col justify-end gap-[2px] px-[12%]" style={{ height: `${((people + bots) / nice) * 100}%` }}>
                  {bots > 0 && (
                    <span
                      className="w-full rounded-t-[4px]"
                      style={{ flexGrow: bots, background: "var(--series-bots)", minHeight: 2 }}
                    />
                  )}
                  {people > 0 && (
                    <span
                      className={`w-full ${bots > 0 ? "" : "rounded-t-[4px]"}`}
                      style={{ flexGrow: people, background: "var(--series-people)", minHeight: 2 }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="ml-10 flex gap-[2px] text-[10px] text-muted">
        {days.map((d, i) => (
          <span key={d.day} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center">
            {i % every === 0 ? label(d.day) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

function niceMax(n: number): number {
  const pow = 10 ** Math.floor(Math.log10(n));
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (step * pow >= n) return step * pow;
  }
  return 10 * pow;
}
