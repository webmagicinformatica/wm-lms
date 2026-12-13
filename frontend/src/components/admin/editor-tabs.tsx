"use client";

import { useEffect, useRef, useState } from "react";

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

  const barRef = useRef<HTMLDivElement>(null);

  // On narrow screens the tab bar scrolls sideways: keep the active tab in view.
  useEffect(() => {
    const bar = barRef.current;
    const tab = bar?.querySelector<HTMLElement>('[data-active="true"]');
    if (bar && tab && bar.scrollWidth > bar.clientWidth) {
      bar.scrollLeft = Math.max(0, tab.offsetLeft - bar.offsetLeft - 16);
    }
  }, [active]);

  return (
    <div className="flex flex-col gap-6">
      <div ref={barRef} className="flex gap-6 overflow-x-auto shadow-[inset_0_-1px_0_var(--border-color)] [scrollbar-width:none]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-active={active === tab.id}
            onClick={() => setActive(tab.id)}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-1 pb-3 pt-2 text-sm font-medium transition-colors ${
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
