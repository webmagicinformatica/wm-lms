"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { LogoutButton } from "@/components/logout-button";
import { ChevronDownIcon, UserIcon } from "@/components/ui/icons";

export function ProfileMenu({ name, dashboardHref }: { name: string; dashboardHref: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full px-1 py-1.5 text-sm text-foreground transition-colors hover:bg-background sm:px-2"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 text-accent">
          <UserIcon className="h-4 w-4" />
        </span>
        <span className="hidden max-w-[10rem] truncate font-medium lg:inline">{name}</span>
        <ChevronDownIcon className={`hidden h-3.5 w-3.5 text-muted transition-transform sm:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
          <span className="block truncate px-3 py-1.5 text-sm font-semibold text-foreground lg:hidden">{name}</span>
          <Link
            href={dashboardHref}
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-background hover:text-foreground"
          >
            Dashboard
          </Link>
          <LogoutButton className="block w-full rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-background hover:text-foreground" />
        </div>
      )}
    </div>
  );
}
