"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { ChevronDownIcon, ChevronsLeftIcon, ChevronsRightIcon } from "@/components/ui/icons";

const STORAGE_KEY = "lesson-sidebar-collapsed";
const CHANGE_EVENT = "lesson-sidebar-collapsed-change";

// The collapsed choice lives in localStorage (per viewer, remembered across
// lessons); the server and first paint assume expanded.
function subscribeCollapsed(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
function readCollapsed() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}
const iconBtn =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-foreground";

/** Two-column study layout under the StudyBar: the curriculum on the left
 * and the lesson filling the rest. On desktop the curriculum collapses
 * (« button) to a slim numbered strip (`rail`) rather than disappearing,
 * and the choice is remembered across lessons.
 * Progress lives in the StudyBar, and resources/discussion sit under the
 * lesson, so there is no right-hand column taking width from the video.
 *
 * On phones the lesson comes first, with the curriculum in a slim "Course
 * content" bar that sticks under the StudyBar and opens as a scrollable
 * panel (closing again after navigating). */
export function LessonLayout({
  sidebar,
  rail,
  children,
}: {
  sidebar: React.ReactNode;
  /** Collapsed curriculum: one numbered square per item. */
  rail: React.ReactNode;
  children: React.ReactNode;
}) {
  const collapsed = useSyncExternalStore(subscribeCollapsed, readCollapsed, () => false);
  const column = useRef<HTMLDivElement>(null);

  // Keep the current item in view inside the (scrollable) column.
  useEffect(() => {
    const current = column.current?.querySelector<HTMLElement>('[data-current="true"], [aria-current="page"]');
    current?.scrollIntoView({ block: "nearest" });
  }, [collapsed]);

  function setCollapsedAndRemember(next: boolean) {
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      /* storage unavailable: the choice just won't stick */
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
  const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState(pathname);
  if (openPath !== pathname) {
    setOpenPath(pathname);
    setMobileCurriculumOpen(false);
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Phone: sticky "Course content" bar under the StudyBar. */}
      <div className="sticky top-14 z-20 -mx-4 -mt-4 border-b border-border bg-background/95 px-4 py-2 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setMobileCurriculumOpen((o) => !o)}
          aria-expanded={mobileCurriculumOpen}
          className="flex w-full items-center justify-between rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-foreground"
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
          className="hidden w-12 shrink-0 flex-col items-center gap-2 lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:overscroll-contain lg:pb-4"
        >
          <button
            type="button"
            onClick={() => setCollapsedAndRemember(false)}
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
          className="hidden w-72 shrink-0 flex-col gap-2 lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:overscroll-contain lg:pb-4"
        >
          <div className="flex items-center justify-between pl-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Course content</p>
            <button
              type="button"
              onClick={() => setCollapsedAndRemember(true)}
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

      <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col gap-6">{children}</div>
    </div>
  );
}
