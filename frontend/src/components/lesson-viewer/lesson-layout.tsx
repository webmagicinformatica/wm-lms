"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";

import { ChevronDownIcon, ChevronsRightIcon, TheatreIcon } from "@/components/ui/icons";
import {
  COLLAPSED_KEY,
  CURRICULUM_TOGGLE_EVENT,
  THEATRE_KEY,
  collapseCurriculum,
  expandCurriculum,
  useFlag,
  writeFlag,
} from "@/components/lesson-viewer/lesson-prefs";

const TheatreContext = createContext<{ theatre: boolean; setTheatre: (on: boolean) => void }>({
  theatre: false,
  setTheatre: () => {},
});

/** Study layout under the StudyBar, shared by lesson, lab and quiz pages
 * (LessonPlayer mockup):
 *
 * - left: the course content (`sidebar`), a full-height 320px column. The «
 *   button in its header collapses it to a slim numbered strip (`rail`) and
 *   » expands it again; the choice is remembered across lessons in
 *   localStorage ("lesson-sidebar-collapsed"). The study bar's course
 *   content button does the same.
 * - right: the lesson itself (`children`), centered in a 1080px column
 *   (up to 100rem with `wide`, used by practice labs).
 *   There is no third column.
 *
 * Theatre mode (toggled next to the lesson title, remembered as
 * "lesson-theatre-mode") shows the course content as the rail and lets the
 * lesson column (and so the video) grow; it does not change the remembered
 * collapse choice. Expanding the course content (») leaves theatre mode.
 *
 * On phones the lesson comes first, with the course content in a slim
 * "Course content" bar that sticks under the StudyBar and opens as a
 * scrollable panel (closing again after navigating). */
export function LessonLayout({
  sidebar,
  rail,
  children,
  wide = false,
}: {
  sidebar: React.ReactNode;
  /** Collapsed course content: one numbered square per item. */
  rail: React.ReactNode;
  children: React.ReactNode;
  /** Let the lesson column use the whole width next to the course content
   * (practice labs: steps beside a terminal), as theatre mode does. */
  wide?: boolean;
}) {
  const collapsedPref = useFlag(COLLAPSED_KEY);
  const theatre = useFlag(THEATRE_KEY);
  const collapsed = collapsedPref || theatre;
  const column = useRef<HTMLElement>(null);

  // Keep the current item in view inside the (scrollable) column.
  useEffect(() => {
    const current = column.current?.querySelector<HTMLElement>('[data-current="true"], [aria-current="page"]');
    current?.scrollIntoView({ block: "nearest" });
  }, [collapsed]);

  const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState(pathname);
  if (openPath !== pathname) {
    setOpenPath(pathname);
    setMobileCurriculumOpen(false);
  }

  // The study bar's course content button.
  useEffect(() => {
    function onToggle() {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        if (collapsed) expandCurriculum();
        else collapseCurriculum();
      } else {
        setMobileCurriculumOpen((o) => !o);
      }
    }
    window.addEventListener(CURRICULUM_TOGGLE_EVENT, onToggle);
    return () => window.removeEventListener(CURRICULUM_TOGGLE_EVENT, onToggle);
  }, [collapsed]);

  const desktopColumn = "hidden print:hidden! shrink-0 border-r border-border bg-surface lg:sticky lg:top-14 lg:flex lg:h-[calc(100dvh-3.5rem)] lg:flex-col lg:overflow-y-auto lg:overscroll-contain";

  return (
    <TheatreContext.Provider value={{ theatre, setTheatre: (on) => writeFlag(THEATRE_KEY, on) }}>
      <div className="flex flex-1 flex-col lg:flex-row lg:items-start">
        {/* Phone: sticky "Course content" bar under the StudyBar. */}
        <div className="sticky top-14 z-20 border-b border-border bg-background/95 px-4 py-2 backdrop-blur lg:hidden print:hidden">
          <button
            type="button"
            onClick={() => setMobileCurriculumOpen((o) => !o)}
            aria-expanded={mobileCurriculumOpen}
            className="flex min-h-11 w-full items-center justify-between rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Course content
            <ChevronDownIcon
              className={`h-4 w-4 text-muted transition-transform ${mobileCurriculumOpen ? "rotate-180" : ""}`}
            />
          </button>
          {mobileCurriculumOpen && (
            <div className="mt-2 max-h-[65vh] overflow-y-auto overscroll-contain rounded-[14px] border border-border bg-surface">
              {sidebar}
            </div>
          )}
        </div>

        {collapsed ? (
          <aside ref={column} className={`${desktopColumn} w-14 items-center gap-2 pb-3`}>
            {/* Stays in reach while the strip scrolls. */}
            <div className="sticky top-0 z-10 flex w-full justify-center bg-surface pt-3 pb-1">
              <button
                type="button"
                onClick={expandCurriculum}
                aria-label="Expand course content"
                title="Expand course content"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <ChevronsRightIcon className="h-4 w-4" />
              </button>
            </div>
            {/* Own wrapper: a server-passed element can't sit in a children array (React key warning). */}
            <div className="flex flex-col items-center">{rail}</div>
          </aside>
        ) : (
          <aside ref={column} className={`${desktopColumn} w-80`}>
            {sidebar}
          </aside>
        )}

        <div className="min-w-0 flex-1 px-4 pb-28 pt-4 sm:pt-6 lg:px-8">
          <div className={`mx-auto flex w-full flex-col gap-[18px] ${theatre || wide ? "max-w-[100rem]" : "max-w-[1080px]"}`}>
            {children}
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
      title={theatre ? "Exit theatre mode" : "Theatre mode: shrink the course content so the video can grow"}
      className={`hidden min-h-11 shrink-0 items-center gap-2 rounded-[10px] border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:inline-flex ${
        theatre ? "border-accent text-accent" : "border-border text-foreground hover:bg-surface"
      }`}
    >
      <TheatreIcon className="h-4 w-4" />
      Theatre
    </button>
  );
}
