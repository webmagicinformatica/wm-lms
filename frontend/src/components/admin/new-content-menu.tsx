"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ChevronDownIcon, PlusIcon } from "@/components/ui/icons";

const OPTIONS = [
  { label: "Lesson", href: "/instructor/content/lessons/new" },
  { label: "Lab", href: "/instructor/content/labs/new" },
  { label: "Quiz", href: "/instructor/content/quizzes/new" },
];

export function NewContentMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
      >
        <PlusIcon className="h-3.5 w-3.5" />
        New content
        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-10 mt-1 flex w-44 flex-col overflow-hidden rounded-md border border-border bg-surface py-1 shadow-lg"
        >
          {OPTIONS.map((option) => (
            <Link
              key={option.href}
              href={option.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="px-3 py-2 text-sm text-foreground hover:bg-background"
            >
              {option.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
