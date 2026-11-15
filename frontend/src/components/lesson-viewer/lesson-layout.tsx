"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { ChevronDownIcon, PanelLeftIcon } from "@/components/ui/icons";

const toggleBtn =
  "flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:text-foreground";

/** Two-column study layout under the StudyBar: the curriculum on the left
 * (hideable on desktop for even more room) and the lesson filling the rest.
 * Progress lives in the StudyBar, and resources/discussion sit under the
 * lesson, so there is no right-hand column taking width from the video.
 *
 * On phones the lesson comes first, with the curriculum in a slim "Course
 * content" bar that sticks under the StudyBar and opens as a scrollable
 * panel (closing again after navigating). */
export function LessonLayout({
  sidebar,
  children,
}: {
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  const [showSidebar, setShowSidebar] = useState(true);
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

      {showSidebar ? (
        <div className="hidden w-72 shrink-0 flex-col gap-2 lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:overscroll-contain lg:pb-4">
          <div className="flex items-center justify-between px-1">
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
          title="Show course content"
          className="sticky top-20 hidden h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-muted transition-colors hover:text-foreground lg:flex"
        >
          <PanelLeftIcon className="h-4 w-4" />
        </button>
      )}

      <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col gap-6">{children}</div>
    </div>
  );
}
