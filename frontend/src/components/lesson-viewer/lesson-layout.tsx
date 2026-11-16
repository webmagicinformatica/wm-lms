"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { ChevronDownIcon, ChevronsLeftIcon, ChevronsRightIcon, TheatreIcon } from "@/components/ui/icons";

const COLLAPSED_KEY = "lesson-sidebar-collapsed";
const THEATRE_KEY = "lesson-theatre-mode";
const CHANGE_EVENT = "lesson-layout-pref-change";

// Viewer preferences live in localStorage (per viewer, remembered across
// lessons, labs and quizzes); the server and first paint assume "off".
function subscribePrefs(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
function readFlag(key: string) {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
function writeFlag(key: string, value: boolean) {
  try {
    window.localStorage.setItem(key, value ? "1" : "0");
  } catch {
    /* storage unavailable: the choice just won't stick */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
function useFlag(key: string) {
  return useSyncExternalStore(subscribePrefs, () => readFlag(key), () => false);
}

const TheatreContext = createContext<{ theatre: boolean; setTheatre: (on: boolean) => void }>({
  theatre: false,
  setTheatre: () => {},
});

const iconBtn =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Study layout under the StudyBar, shared by lesson, lab and quiz pages:
 *
 * - left: the curriculum. On desktop it collapses (« button) to a slim
 *   numbered strip (`rail`) and expands again (»); the choice is remembered
 *   across lessons in localStorage ("lesson-sidebar-collapsed").
 * - middle: the lesson itself (`children`).
 * - right (`aside`, optional): a panel of tabs (notes, resources, discussion,
 *   instructor). It sits beside the lesson when the content area is wide
 *   enough (a container query, so it also depends on whether the curriculum
 *   is collapsed) and drops under the lesson otherwise.
 *
 * Theatre mode (toggled from the video, remembered as "lesson-theatre-mode")
 * shows the curriculum as the rail and moves the side panel under the
 * lesson so the video can grow; it does not change the remembered collapse
 * choice. Expanding the curriculum (») leaves theatre mode.
 *
 * On phones the lesson comes first, with the curriculum in a slim "Course
 * content" bar that sticks under the StudyBar and opens as a scrollable
 * panel (closing again after navigating). */
export function LessonLayout({
  sidebar,
  rail,
  aside,
  children,
}: {
  sidebar: React.ReactNode;
  /** Collapsed curriculum: one numbered square per item. */
  rail: React.ReactNode;
  /** Side panel (tabs), beside the lesson on wide screens, under it otherwise. */
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const collapsedPref = useFlag(COLLAPSED_KEY);
  const theatre = useFlag(THEATRE_KEY);
  const collapsed = collapsedPref || theatre;
  const column = useRef<HTMLDivElement>(null);

  // Keep the current item in view inside the (scrollable) column.
  useEffect(() => {
    const current = column.current?.querySelector<HTMLElement>('[data-current="true"], [aria-current="page"]');
    current?.scrollIntoView({ block: "nearest" });
  }, [collapsed]);

  function expand() {
    if (theatre) writeFlag(THEATRE_KEY, false);
    writeFlag(COLLAPSED_KEY, false);
  }

  const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState(pathname);
  if (openPath !== pathname) {
    setOpenPath(pathname);
    setMobileCurriculumOpen(false);
  }

  return (
    <TheatreContext.Provider value={{ theatre, setTheatre: (on) => writeFlag(THEATRE_KEY, on) }}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Phone: sticky "Course content" bar under the StudyBar. */}
        <div className="sticky top-14 z-20 -mx-4 -mt-4 border-b border-border bg-background/95 px-4 py-2 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileCurriculumOpen((o) => !o)}
            aria-expanded={mobileCurriculumOpen}
            className="flex w-full items-center justify-between rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Course content
            <ChevronDownIcon
              className={`h-4 w-4 text-muted transition-transform ${mobileCurriculumOpen ? "rotate-180" : ""}`}
            />
          </button>
          {mobileCurriculumOpen && <div className="mt-2 max-h-[60vh] overflow-y-auto overscroll-contain pb-1">{sidebar}</div>}
        </div>

        {collapsed ? (
          <div
            ref={column}
            className="hidden w-12 shrink-0 flex-col items-center gap-2 lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:overscroll-contain lg:pb-4"
          >
            <button
              type="button"
              onClick={expand}
              aria-label="Expand course content"
              title="Expand course content"
              className={iconBtn}
            >
              <ChevronsRightIcon className="h-4 w-4" />
            </button>
            {rail}
          </div>
        ) : (
          <div
            ref={column}
            className="hidden w-72 shrink-0 flex-col gap-2 lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:overscroll-contain lg:pb-4"
          >
            <div className="flex items-center justify-between pl-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Course content</p>
              <button
                type="button"
                onClick={() => writeFlag(COLLAPSED_KEY, true)}
                aria-label="Collapse course content"
                title="Collapse course content"
                className={iconBtn}
              >
                <ChevronsLeftIcon className="h-4 w-4" />
              </button>
            </div>
            {sidebar}
          </div>
        )}

        {/* Container query: the side panel goes beside the lesson only when
            this area (not the window) is at least 64rem wide. */}
        <div className="@container min-w-0 flex-1">
          <div
            className={`mx-auto grid w-full max-w-[112rem] grid-cols-1 items-start gap-6 ${
              aside && !theatre ? "@5xl:grid-cols-[minmax(0,1fr)_22rem] @7xl:grid-cols-[minmax(0,1fr)_24rem]" : ""
            }`}
          >
            <div className="flex min-w-0 flex-col gap-6">{children}</div>
            {aside && (
              <div
                className={`min-w-0 ${
                  theatre
                    ? ""
                    : "@5xl:sticky @5xl:top-20 @5xl:max-h-[calc(100dvh-6rem)] @5xl:overflow-y-auto @5xl:overscroll-contain"
                }`}
              >
                {aside}
              </div>
            )}
          </div>
        </div>
      </div>
    </TheatreContext.Provider>
  );
}

/** "Theatre mode" button for pages with a video (desktop only). */
export function TheatreToggle() {
  const { theatre, setTheatre } = useContext(TheatreContext);
  return (
    <button
      type="button"
      onClick={() => setTheatre(!theatre)}
      aria-pressed={theatre}
      title={theatre ? "Exit theatre mode" : "Theatre mode: hide the side panels so the video can grow"}
      className={`hidden h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:flex ${
        theatre ? "border-accent/40 bg-accent/10 text-accent" : "border-border text-muted hover:bg-surface hover:text-foreground"
      }`}
    >
      <TheatreIcon className="h-4 w-4" />
      Theatre mode
    </button>
  );
}
