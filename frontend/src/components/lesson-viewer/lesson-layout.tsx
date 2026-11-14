"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { ChevronDownIcon, PanelLeftIcon, PanelRightIcon } from "@/components/ui/icons";

const toggleBtn =
  "flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground";
const collapsedRailBtn =
  "hidden h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-muted transition-colors hover:text-foreground lg:flex";

/** Client wrapper so the curriculum sidebar and lesson-details rail can be
 * hidden to give the lesson content more width -- the sidebar/aside are
 * still server-rendered (passed in as children), this just toggles whether
 * they're mounted. Each toggle button lives at the top of its own column
 * (right of "Course content", top of the right rail) rather than in a
 * shared toolbar, and collapses to a slim icon rail when hidden so there's
 * still a way to bring it back.
 *
 * On phones the columns stack: the lesson itself (or its "enroll to view"
 * notice) comes first, and the curriculum lives in a slim "Course content"
 * bar that sticks under the site header while scrolling and opens as a
 * scrollable panel (closing again after navigating). Lesson details come
 * last. The desktop Hide/Show toggles don't apply there. */
export function LessonLayout({
  sidebar,
  aside,
  children,
}: {
  sidebar: React.ReactNode;
  aside: React.ReactNode;
  children: React.ReactNode;
}) {
  const [showSidebar, setShowSidebar] = useState(true);
  const [showAside, setShowAside] = useState(true);
  const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState(pathname);
  if (openPath !== pathname) {
    setOpenPath(pathname);
    setMobileCurriculumOpen(false);
  }

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Phone: sticky "Course content" bar under the site header. */}
      <div className="sticky top-16 z-20 -mx-6 -mt-2 border-b border-border bg-background/95 px-6 py-2 backdrop-blur lg:hidden">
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

      {showSidebar ? (
        <div className="hidden w-full flex-col gap-2 lg:sticky lg:top-20 lg:flex lg:h-fit lg:w-72 lg:shrink-0">
          <div className="hidden items-center justify-between px-1 lg:flex">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Course content</p>
            <button type="button" onClick={() => setShowSidebar(false)} className={toggleBtn}>
              <PanelLeftIcon className="h-3.5 w-3.5" />
              Hide
            </button>
          </div>
          {sidebar}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowSidebar(true)}
          aria-label="Show course content"
          className={collapsedRailBtn}
        >
          <PanelLeftIcon className="h-4 w-4" />
        </button>
      )}

      <div className="order-1 flex min-w-0 flex-1 flex-col gap-6 lg:order-none">{children}</div>

      {showAside ? (
        <div className="order-3 flex w-full flex-col gap-2 lg:order-none lg:sticky lg:top-20 lg:h-fit lg:w-80 lg:shrink-0">
          <div className="hidden items-center justify-end px-1 lg:flex">
            <button type="button" onClick={() => setShowAside(false)} className={toggleBtn}>
              <PanelRightIcon className="h-3.5 w-3.5" />
              Hide lesson details
            </button>
          </div>
          {aside}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowAside(true)}
          aria-label="Show lesson details"
          className={collapsedRailBtn}
        >
          <PanelRightIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
