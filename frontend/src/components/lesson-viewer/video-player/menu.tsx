"use client";

import { useEffect, useRef } from "react";

import { CheckIcon } from "./icons";

export type MenuItem = { key: string; label: string; lang?: string; hint?: string; checked: boolean; onSelect: () => void };

/**
 * A small popup menu above the control bar (speed, chapters). Opens with
 * focus on the checked item; ↑ ↓ Home End move, Enter/Space choose, Esc or
 * a click outside closes and gives focus back to the button that opened it.
 */
export function PlayerMenu({
  id,
  label,
  items,
  onClose,
  align = "right",
}: {
  id: string;
  label: string;
  items: MenuItem[];
  onClose: (refocus: boolean) => void;
  align?: "left" | "right";
}) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const checked = el?.querySelector<HTMLElement>('[aria-checked="true"]') ?? el?.querySelector<HTMLElement>('[role^="menuitem"]');
    checked?.focus({ preventScroll: true });
    checked?.scrollIntoView({ block: "nearest" });
    function onDown(e: PointerEvent) {
      const t = e.target as Element | null;
      if (el && t && !el.contains(t) && !t.closest(`[aria-controls="${id}"]`)) onClose(false);
    }
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [id, onClose]);

  function onKeyDown(e: React.KeyboardEvent) {
    const list = Array.from(box.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
    const i = list.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (e.key === "ArrowDown") next = (i + 1) % list.length;
    else if (e.key === "ArrowUp") next = (i - 1 + list.length) % list.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = list.length - 1;
    else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose(true);
      return;
    } else if (e.key === "Tab") {
      onClose(false);
      return;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      // Keep arrows inside the menu (not seeking, not changing lesson).
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (next >= 0) {
      e.preventDefault();
      e.stopPropagation();
      list[next]?.focus();
    }
  }

  return (
    <div
      ref={box}
      id={id}
      role="menu"
      aria-label={label}
      onKeyDown={onKeyDown}
      onClick={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      className={`absolute bottom-full z-30 mb-2 max-h-[min(20rem,calc(100cqh-5.5rem))] w-max max-w-[min(20rem,calc(100cqw-1rem))] min-w-[9rem] overflow-y-auto overscroll-contain rounded-xl bg-[#0b1120]/90 p-1.5 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-md ${
        align === "right" ? "right-0" : "left-0"
      }`}
    >
      <p className="sticky -top-1.5 z-10 -mx-1.5 -mt-1.5 rounded-t-xl bg-[#0b1120]/95 px-4 pt-2.5 pb-1.5 text-[11px] font-semibold tracking-wide text-white/60 uppercase">{label}</p>
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="menuitemradio"
          aria-checked={item.checked}
          onClick={() => {
            item.onSelect();
            onClose(true);
          }}
          className={`flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm outline-none hover:bg-white/10 focus-visible:bg-white/10 focus-visible:ring-2 focus-visible:ring-accent ${
            item.checked ? "font-semibold text-accent" : "text-white/90"
          }`}
        >
          <span className="flex h-4 w-4 shrink-0 items-center justify-center">
            {item.checked && <CheckIcon className="h-4 w-4" />}
          </span>
          <span lang={item.lang} className="min-w-0 flex-1 leading-snug">{item.label}</span>
          {item.hint && <span className="shrink-0 pl-3 text-xs text-white/55 tabular-nums">{item.hint}</span>}
        </button>
      ))}
    </div>
  );
}
