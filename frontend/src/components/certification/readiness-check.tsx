"use client";

import { useState } from "react";

/**
 * "Am I ready?" self-check (mockup Certification.dc.html). Client-side only:
 * nothing is saved. The recommendation flips once `threshold` statements are
 * ticked.
 */
export function ReadinessCheck({
  items,
  threshold,
  readyNote,
  notReadyNote,
}: {
  items: string[];
  threshold: number;
  readyNote: string;
  notReadyNote: string;
}) {
  const [checked, setChecked] = useState<boolean[]>(() => items.map(() => false));
  const count = checked.filter(Boolean).length;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="ready-h" className="text-xl font-bold text-foreground">
            Am I ready?
          </h2>
          <span className="text-sm text-muted">Tick what you can already do</span>
        </div>
        <span className="text-sm font-semibold text-foreground" aria-live="polite">
          {count} of {items.length}
        </span>
      </div>
      <ul className="flex flex-col gap-1.5 sm:gap-3.5">
        {items.map((item, i) => (
          <li key={i}>
            <label className="flex min-h-9 cursor-pointer items-center gap-3 text-sm text-foreground sm:text-[15px]">
              <input
                type="checkbox"
                checked={checked[i]}
                onChange={() => setChecked((prev) => prev.map((v, j) => (j === i ? !v : v)))}
                className="h-[18px] w-[18px] shrink-0 accent-[var(--accent)]"
              />
              {item}
            </label>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted" aria-live="polite">
        {count >= threshold ? readyNote : notReadyNote}
      </p>
    </>
  );
}
