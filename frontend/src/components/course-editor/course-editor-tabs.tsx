"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { createContext, useContext, useRef } from "react";

export type CourseEditorTab = { id: string; label: string; count?: number };

const ActiveTabContext = createContext<string | null>(null);

/**
 * Course editor tabs (Details / Curriculum / Pricing / SEO / Certificate /
 * Analytics). The active tab lives in the `?tab=` search param, so it is
 * linkable and survives the redirect after every Server Action (actions send
 * the user back to their `return_to` URL). Switching tabs only rewrites the
 * URL with history.replaceState -- no server round-trip -- because all
 * panels are already rendered: the Details/Pricing/SEO/Certificate panels
 * are one <form>, so unsaved edits on one tab are kept (and saved together)
 * while you look at another.
 *
 * `header` renders above the tab strip inside the sticky bar; panels go in
 * `children` as <CourseEditorTabPanel>s anywhere below.
 */
export function CourseEditorTabs({
  tabs,
  defaultTab,
  header,
  children,
}: {
  tabs: CourseEditorTab[];
  defaultTab: string;
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requested = searchParams.get("tab");
  const active = tabs.some((tab) => tab.id === requested) ? (requested as string) : defaultTab;
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  function select(id: string, focus = false) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", id);
    params.delete("error");
    window.history.replaceState(null, "", `${pathname}?${params.toString()}`);
    if (focus) tabRefs.current[id]?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    select(tabs[next].id, true);
  }

  return (
    <ActiveTabContext.Provider value={active}>
      <div className="sticky top-16 z-30 border-b border-border bg-surface/95 backdrop-blur lg:top-0">
        {header}
        <div
          role="tablist"
          aria-label="Course settings"
          className="flex gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8"
        >
          {tabs.map((tab, index) => {
            const selected = tab.id === active;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`course-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`course-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(tab.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={`-mb-px flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                  selected
                    ? "border-accent text-foreground"
                    : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className="rounded-full bg-background px-1.5 py-0.5 text-xs text-muted">{tab.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {children}
    </ActiveTabContext.Provider>
  );
}

/**
 * One tab's content. `part` lets a tab have extra content outside its main
 * panel (e.g. the Details tab's danger zone, which can't sit inside the
 * details <form> because it is a form of its own); only the main part carries
 * the tabpanel role and the id the tab's aria-controls points at.
 */
export function CourseEditorTabPanel({
  id,
  part,
  className,
  children,
}: {
  id: string;
  part?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const active = useContext(ActiveTabContext);
  const hidden = active !== id;
  if (part) {
    return (
      <div hidden={hidden} className={className}>
        {children}
      </div>
    );
  }
  return (
    <div
      role="tabpanel"
      id={`course-panel-${id}`}
      aria-labelledby={`course-tab-${id}`}
      hidden={hidden}
      tabIndex={0}
      className={className}
    >
      {children}
    </div>
  );
}
