"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { ChevronDownIcon } from "@/components/ui/icons";

/**
 * Dashboard sidebars (student, instructor, admin) are a fixed-width column
 * on desktop. On phones that column would squeeze the page into a sliver,
 * so below `lg` it collapses into a full-width "Menu" bar at the top of the
 * page that expands the same navigation, and closes again after navigating.
 */
export function ResponsiveSidebar({ label = "Menu", children }: { label?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState(pathname);
  if (openPath !== pathname) {
    setOpenPath(pathname);
    setOpen(false);
  }

  return (
    <>
      <div className="hidden lg:flex lg:min-h-0 lg:overflow-hidden">{children}</div>
      <div className="border-b border-border bg-surface lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-foreground"
        >
          {label}
          <ChevronDownIcon className={`h-4 w-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {open && (
          <div className="border-t border-border [&>nav]:w-full [&>nav]:border-r-0">{children}</div>
        )}
      </div>
    </>
  );
}
