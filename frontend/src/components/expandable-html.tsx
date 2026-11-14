"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Admin-authored rich-text description, collapsed to a few lines with a fade
 * and a "Read more" toggle. The toggle only appears when the content is
 * actually taller than the collapsed height.
 */
export function ExpandableHtml({
  html,
  className = "",
  collapsedClassName = "max-h-24 sm:max-h-40",
  buttonClassName = "",
}: {
  html: string;
  className?: string;
  /** Tailwind max-height classes for the collapsed state. */
  collapsedClassName?: string;
  buttonClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 4);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [html]);

  const collapsed = !expanded;
  return (
    <div className="flex flex-col items-start gap-1.5">
      <div
        ref={ref}
        className={`${className} overflow-hidden ${
          collapsed ? `${collapsedClassName} ${overflows ? "[mask-image:linear-gradient(to_bottom,black_55%,transparent)]" : ""}` : ""
        }`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {(overflows || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className={`text-sm font-semibold underline-offset-4 hover:underline ${buttonClassName}`}
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
