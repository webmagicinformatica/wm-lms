"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

const TAB_KEY = "lesson-tab";

export type LessonTab = {
  id: string;
  label: string;
  /** Small count after the label (e.g. number of resources). */
  count?: number | null;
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

/** Overview / Resources / Discussion / Notes under the lesson title row, as
 * an ARIA tabs widget (←/→, Home/End move between tabs). Every panel stays
 * mounted (only hidden), so a half-written note or an open discussion
 * thread survives switching tabs. The last chosen tab is remembered across
 * lessons when that tab exists on the next page too. */
/** Window event that opens a lesson tab: `new CustomEvent(OPEN_TAB_EVENT, { detail: { id } })`. */
export const OPEN_TAB_EVENT = "lesson:open-tab";

export function LessonTabs({ tabs, label = "Lesson details" }: { tabs: LessonTab[]; label?: string }) {
  const baseId = useId();
  const stored = useSyncExternalStore(subscribe, readStoredTab, () => null);
  const [picked, setPicked] = useState<string | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const rootRef = useRef<HTMLDivElement>(null);

  // Other parts of the page (the Ask AI card, the floating Ask AI button)
  // open a tab by dispatching OPEN_TAB_EVENT with {id}.
  useEffect(() => {
    function onOpen(e: Event) {
      const id = (e as CustomEvent<{ id: string }>).detail?.id;
      if (!id || !tabs.some((t) => t.id === id)) return;
      setPicked(id);
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      rootRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      tabRefs.current[id]?.focus({ preventScroll: true });
    }
    window.addEventListener(OPEN_TAB_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_TAB_EVENT, onOpen);
  }, [tabs]);

  const wanted = picked ?? stored;
  const selected = tabs.length === 0 ? null : tabs.some((t) => t.id === wanted) ? wanted! : tabs[0].id;

  // The floating Ask AI button hides itself while the assistant tab is open
  // (body[data-lesson-tab="assistant"]), so it never covers the Ask button.
  useEffect(() => {
    if (!selected) return;
    document.body.dataset.lessonTab = selected;
    return () => {
      delete document.body.dataset.lessonTab;
    };
  }, [selected]);

  if (tabs.length === 0 || !selected) return null;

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
    <div ref={rootRef} className="flex scroll-mt-36 flex-col gap-[18px] lg:scroll-mt-20">
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none]"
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
              className={`-mb-px flex min-h-11 shrink-0 items-center whitespace-nowrap border-b-2 px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                isSelected ? "border-accent text-foreground dark:text-accent" : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              {tab.label}
              {tab.count ? <span className="ml-1.5 text-xs text-muted">{tab.count}</span> : null}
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
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
