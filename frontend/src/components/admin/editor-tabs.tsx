"use client";

import { useState } from "react";

export function EditorTabs({
  tabs,
  defaultTabId,
}: {
  tabs: { id: string; label: string; count?: number; content: React.ReactNode }[];
  defaultTabId?: string;
}) {
  const [active, setActive] = useState(
    defaultTabId && tabs.some((tab) => tab.id === defaultTabId) ? defaultTabId : tabs[0].id,
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-6 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActive(tab.id)}
            className={`-mb-px flex items-center gap-1.5 border-b-2 px-1 pb-3 text-sm font-medium transition-colors ${
              active === tab.id
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="rounded-full bg-background px-1.5 py-0.5 text-xs text-muted">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} className={tab.id === active ? "flex flex-col gap-6" : "hidden"}>
          {tab.content}
        </div>
      ))}
    </div>
  );
}
