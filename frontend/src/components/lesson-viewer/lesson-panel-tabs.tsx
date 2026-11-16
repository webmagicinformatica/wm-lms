"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";

const TAB_KEY = "lesson-panel-tab";

export type LessonPanelTab = {
  id: string;
  label: string;
  /** Small count after the label (e.g. number of resources). */
  count?: number;
  content: React.ReactNode;
};

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}
function readStoredTab() {
  try {
    return window.localStorage.getItem(TAB_KEY);
  } catch {
    return null;
  }
}

/** The lesson's side panel: Notes / Resources / Discussion / Instructor as an
 * ARIA tabs widget (arrow keys, Home/End move between tabs). Every panel
 * stays mounted (only hidden), so a half-written note or an open discussion
 * thread survives switching tabs. The last chosen tab is remembered across
 * lessons when that tab exists on the next page too. */
export function LessonPanelTabs({ tabs, label = "Lesson tools" }: { tabs: LessonPanelTab[]; label?: string }) {
  const baseId = useId();
  const stored = useSyncExternalStore(subscribe, readStoredTab, () => null);
  const [picked, setPicked] = useState<string | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  if (tabs.length === 0) return null;
  const wanted = picked ?? stored;
  const selected = tabs.some((t) => t.id === wanted) ? wanted! : tabs[0].id;

  function select(id: string, focus = false) {
    setPicked(id);
    try {
      window.localStorage.setItem(TAB_KEY, id);
    } catch {
      /* storage unavailable */
    }
    if (focus) tabRefs.current[id]?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const i = tabs.findIndex((t) => t.id === selected);
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next === null) return;
    // preventDefault also stops the page's ←/→ lesson navigation.
    e.preventDefault();
    select(tabs[next].id, true);
  }

  return (
    <section aria-label={label} className="flex flex-col rounded-2xl border border-border bg-surface">
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="flex overflow-x-auto border-b border-border px-1 [scrollbar-width:none]"
      >
        {tabs.map((tab) => {
          const isSelected = tab.id === selected;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => select(tab.id)}
              className={`-mb-px flex min-h-11 flex-1 shrink-0 items-center justify-center gap-1 whitespace-nowrap border-b-2 px-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                isSelected ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              {tab.label}
              {tab.count ? <span className="text-xs font-medium text-muted">{tab.count}</span> : null}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== selected}
          tabIndex={0}
          className="@container p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:p-5"
        >
          {tab.content}
        </div>
      ))}
    </section>
  );
}
