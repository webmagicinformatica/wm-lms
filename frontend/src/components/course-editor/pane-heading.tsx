"use client";

import { useEffect, useRef } from "react";

/**
 * Heading of the Curriculum tab's edit pane. When the selection changes it
 * takes focus (so keyboard and screen-reader users land on what they just
 * picked in the tree) and, on narrow screens where the pane sits below the
 * tree, scrolls the pane into view. Skipped on first render so loading the
 * page doesn't steal focus.
 */
export function PaneHeading({ itemKey, children }: { itemKey: string; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const firstKey = useRef(itemKey);

  useEffect(() => {
    if (firstKey.current === itemKey) return;
    firstKey.current = "";
    const heading = ref.current;
    if (!heading) return;
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    heading.focus({ preventScroll: wide });
    if (!wide) heading.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [itemKey]);

  return (
    <h2 ref={ref} tabIndex={-1} className="scroll-mt-48 text-lg font-semibold break-words focus:outline-none">
      {children}
    </h2>
  );
}
