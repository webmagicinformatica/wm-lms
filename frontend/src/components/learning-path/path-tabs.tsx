"use client";

import { useState } from "react";

const TABS = [
  ["overview", "Path Overview"],
  ["curriculum", "Curriculum"],
  ["milestones", "Milestones"],
  ["leaderboard", "Leaderboard"],
] as const;

type TabId = (typeof TABS)[number][0];

export function PathTabs({
  overview,
  curriculum,
  milestones,
  leaderboard,
}: {
  overview: React.ReactNode;
  curriculum: React.ReactNode;
  milestones: React.ReactNode;
  leaderboard: React.ReactNode;
}) {
  const [active, setActive] = useState<TabId>("overview");
  const panels: Record<TabId, React.ReactNode> = { overview, curriculum, milestones, leaderboard };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-6 overflow-x-auto border-b border-border">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActive(id)}
            className={`-mb-px shrink-0 border-b-2 px-1 pb-3 text-sm font-medium transition-colors ${
              active === id
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {panels[active]}
    </div>
  );
}
