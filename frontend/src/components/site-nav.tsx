"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  BookOpenIcon,
  ChevronDownIcon,
  HomeIcon,
  InfoIcon,
  LayersIcon,
  MailIcon,
  NewspaperIcon,
  RouteIcon,
  TagIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { MenuItem } from "@/lib/types";

const ICON_MAP: Record<string, typeof HomeIcon> = {
  home: HomeIcon,
  "book-open": BookOpenIcon,
  layers: LayersIcon,
  route: RouteIcon,
  trophy: TrophyIcon,
  tag: TagIcon,
  users: UsersIcon,
  newspaper: NewspaperIcon,
  info: InfoIcon,
  mail: MailIcon,
};

export const MENU_ICON_KEYS = Object.keys(ICON_MAP);

const linkClass = (active: boolean) =>
  active
    ? "flex items-center gap-1.5 rounded-full bg-accent/15 px-3.5 py-1.5 text-base font-semibold text-accent"
    : "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-base text-muted transition-colors hover:text-foreground";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function ItemIcon({ iconKey, className }: { iconKey: string | null; className: string }) {
  const Icon = iconKey ? ICON_MAP[iconKey] : undefined;
  return Icon ? <Icon className={className} /> : null;
}

function DropdownItem({ item, pathname }: { item: MenuItem; pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const active = item.children.some((child) => child.href && isActive(pathname, child.href));

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={linkClass(active)}
      >
        <ItemIcon iconKey={item.icon_key} className="h-4 w-4" />
        {item.label}
        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
          {item.children.map((child) => (
            <Link
              key={child.id}
              href={child.href ?? "#"}
              onClick={() => setOpen(false)}
              className={
                child.href && isActive(pathname, child.href)
                  ? "flex items-center gap-2 rounded-lg bg-accent/15 px-3 py-2 text-sm font-semibold text-accent"
                  : "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-background hover:text-foreground"
              }
            >
              <ItemIcon iconKey={child.icon_key} className="h-4 w-4" />
              {child.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function SiteNav({ items }: { items: MenuItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="hidden items-center gap-1 md:flex">
      {items.map((item) =>
        item.children.length > 0 ? (
          <DropdownItem key={item.id} item={item} pathname={pathname} />
        ) : (
          <Link
            key={item.id}
            href={item.href ?? "#"}
            className={linkClass(item.href ? isActive(pathname, item.href) : false)}
          >
            <ItemIcon iconKey={item.icon_key} className="h-4 w-4" />
            {item.label}
          </Link>
        ),
      )}
    </nav>
  );
}
