"use client";

import { usePathname, useRouter } from "next/navigation";
import { KeyboardEvent, useEffect, useRef, useState, useTransition } from "react";

import { SearchIcon } from "@/components/ui/icons";

import { COURSE_SORTS, COURSE_TABS, CourseSort, CourseTab, PANEL_ID, tabId } from "./filters";

/** Tabs (In progress / Completed / All), search and sort for My Courses.
 * State lives in the URL (?tab=&q=&sort=) so a filtered view is linkable
 * and the server page does the filtering. Search and sort sit in a GET
 * form, so they still work before hydration. */
export function MyCoursesToolbar({
  tab,
  q,
  sort,
  counts,
}: {
  tab: CourseTab;
  q: string;
  sort: CourseSort;
  counts: Record<CourseTab, number>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState(q);
  const tabRefs = useRef<Record<CourseTab, HTMLButtonElement | null>>({ progress: null, completed: null, all: null });

  function navigate(changes: Partial<{ tab: string; q: string; sort: string }>) {
    // Read the live URL, not the searchParams captured at render: the
    // debounced search below can fire after a tab click has already changed
    // ?tab=, and a stale snapshot would drop it.
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  // Debounced search-as-you-type.
  useEffect(() => {
    if (query === q) return;
    const timer = setTimeout(() => navigate({ q: query.trim() }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % COURSE_TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + COURSE_TABS.length) % COURSE_TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = COURSE_TABS.length - 1;
    if (next === null) return;
    event.preventDefault();
    const key = COURSE_TABS[next].key;
    tabRefs.current[key]?.focus();
    navigate({ tab: key === "progress" ? "" : key });
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div
        role="tablist"
        aria-label="Filter courses"
        className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1"
      >
        {COURSE_TABS.map(({ key, label }, index) => {
          const selected = key === tab;
          return (
            <button
              key={key}
              ref={(el) => {
                tabRefs.current[key] = el;
              }}
              id={tabId(key)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={PANEL_ID}
              tabIndex={selected ? 0 : -1}
              onClick={() => navigate({ tab: key === "progress" ? "" : key })}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${
                selected ? "bg-accent text-accent-foreground" : "text-muted hover:bg-background hover:text-foreground"
              }`}
            >
              {label}
              <span
                className={`rounded-full px-1.5 text-xs ${selected ? "bg-accent-foreground/15" : "bg-background text-foreground"}`}
              >
                {counts[key]}
              </span>
            </button>
          );
        })}
      </div>

      <form
        role="search"
        method="get"
        action={pathname}
        onSubmit={(event) => {
          event.preventDefault();
          navigate({ q: query.trim() });
        }}
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        {tab !== "progress" && <input type="hidden" name="tab" value={tab} />}
        <label className="flex min-h-10 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-foreground sm:w-64 sm:flex-none">
          <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
          <span className="sr-only">Search my courses</span>
          <input
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Sort</span>
          <select
            name="sort"
            value={sort}
            onChange={(event) => navigate({ sort: event.target.value === "recent" ? "" : event.target.value })}
            className="min-h-10 flex-1 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            {COURSE_SORTS.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <noscript>
          <button type="submit" className="min-h-10 rounded-lg border border-border px-3 text-sm">
            Apply
          </button>
        </noscript>
      </form>
    </div>
  );
}
