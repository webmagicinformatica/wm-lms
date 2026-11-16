"use client";

import { useRef } from "react";

import { ChatIcon, CloseIcon, MenuIcon } from "@/components/ui/icons";
import {
  COLLAPSED_KEY,
  CURRICULUM_TOGGLE_EVENT,
  THEATRE_KEY,
  useFlag,
} from "@/components/lesson-viewer/lesson-prefs";

const ghost =
  "inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] border border-border text-sm font-semibold text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Study bar button that shows / hides the course content (sidebar on
 * desktop, the course content panel on phones). */
export function CourseContentToggle() {
  const collapsed = useFlag(COLLAPSED_KEY);
  const theatre = useFlag(THEATRE_KEY);
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(CURRICULUM_TOGGLE_EVENT))}
      aria-label="Toggle course content"
      aria-expanded={!(collapsed || theatre)}
      title="Course content"
      className={`${ghost} w-10 px-0`}
    >
      <MenuIcon className="h-[18px] w-[18px]" />
    </button>
  );
}

/** "Ask instructor" in the study bar: opens the Talk to instructor booking
 * panel (children, rendered on the server) in a modal dialog. */
export function AskInstructorButton({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        className={`${ghost} px-3 sm:px-4`}
      >
        <ChatIcon className="h-4 w-4" />
        <span className="hidden sm:inline">Ask instructor</span>
        <span className="sr-only sm:hidden">Ask instructor</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="ask-instructor-title"
        onClick={(e) => {
          // Click on the backdrop (outside the panel) closes it.
          if (e.target === dialog.current) dialog.current?.close();
        }}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-[14px] border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/60"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="ask-instructor-title" className="text-base font-semibold">
              Talk to instructor
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
