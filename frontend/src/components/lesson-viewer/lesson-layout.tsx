"use client";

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
 * On phones the columns stack, so the order changes: the lesson itself (or
 * its "enroll to view" notice) comes first, right under the title; the
 * curriculum follows as a collapsed "Course content" button; lesson details
 * come last. The desktop Hide/Show toggles don't apply there. */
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

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {showSidebar ? (
        <div className="order-2 flex w-full flex-col gap-2 lg:order-none lg:sticky lg:top-20 lg:h-fit lg:w-72 lg:shrink-0">
          {/* Phone: one tappable row that expands the curriculum. */}
          <button
            type="button"
            onClick={() => setMobileCurriculumOpen((o) => !o)}
            aria-expanded={mobileCurriculumOpen}
            className="flex w-full items-center justify-between rounded-lg border border-border bg-surface px-4 py-3 text-sm font-semibold text-foreground lg:hidden"
          >
            Course content
            <ChevronDownIcon
              className={`h-4 w-4 text-muted transition-transform ${mobileCurriculumOpen ? "rotate-180" : ""}`}
            />
          </button>
          <div className="hidden items-center justify-between px-1 lg:flex">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Course content</p>
            <button type="button" onClick={() => setShowSidebar(false)} className={toggleBtn}>
              <PanelLeftIcon className="h-3.5 w-3.5" />
              Hide
            </button>
          </div>
          <div className={mobileCurriculumOpen ? "block" : "hidden lg:block"}>{sidebar}</div>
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
