"use client";

import { useId, useState } from "react";

/** Milestones / Leaderboard tabs for logged-in learners (accessible tablist). */
export function PathTabs({ tabs }: { tabs: { id: string; label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const baseId = useId();

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" className="flex gap-6 overflow-x-auto border-b border-border">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            id={`${baseId}-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={active === id}
            aria-controls={`${baseId}-panel-${id}`}
            onClick={() => setActive(id)}
            className={`-mb-px shrink-0 border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${
              active === id ? "border-accent text-accent" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ id, content }) => (
        <div
          key={id}
          id={`${baseId}-panel-${id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${id}`}
          hidden={active !== id}
        >
          {content}
        </div>
      ))}
    </div>
  );
}
