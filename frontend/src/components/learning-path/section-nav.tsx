"use client";

import { useEffect, useState } from "react";

export type SectionNavItem = { id: string; label: string };

/** Site header (h-16) + this bar; a section counts as current once its top passes this line. */
const ACTIVE_LINE_PX = 140;

/**
 * Sticky "On this page" bar. Desktop: underlined tabs. Phones: scrollable
 * pill chips with a fade on the right edge (mockup LearningPathMobile), in
 * the phone section order (roadmap first).
 */
export function SectionNav({ items, mobileItems }: { items: SectionNavItem[]; mobileItems: SectionNavItem[] }) {
  const [active, setActive] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      let current = "";
      let currentTop = -Infinity;
      for (const { id } of items) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        // Phones reorder sections, so pick the one closest above the line
        // rather than the last in list order.
        if (top - ACTIVE_LINE_PX <= 0 && top > currentTop) {
          current = id;
          currentTop = top;
        }
      }
      if (!current) {
        // Nothing scrolled past yet: the first section on screen.
        let best = Infinity;
        for (const { id } of items) {
          const top = document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
          if (top < best) {
            best = top;
            current = id;
          }
        }
      }
      setActive(current);
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  return (
    <div className="sticky top-16 z-30 border-b border-border bg-background/95 backdrop-blur">
      <nav
        aria-label="On this page"
        className="mx-auto hidden w-full max-w-[1232px] gap-6 overflow-x-auto px-6 sm:flex"
      >
        {items.map(({ id, label }) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={active === id ? "location" : undefined}
            className={`shrink-0 whitespace-nowrap border-b-2 px-1 py-3.5 text-sm font-semibold transition-colors ${
              active === id ? "border-accent text-accent" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="relative sm:hidden">
        <nav aria-label="On this page" className="flex gap-2 overflow-x-auto px-4 py-2.5 pr-10">
          {mobileItems.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold ${
                active === id
                  ? "bg-accent text-accent-foreground"
                  : "border border-border bg-surface text-slate-700 dark:text-[#cbd5e1]"
              }`}
            >
              {label}
            </a>
          ))}
        </nav>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-r from-transparent to-background"
        />
      </div>
    </div>
  );
}
