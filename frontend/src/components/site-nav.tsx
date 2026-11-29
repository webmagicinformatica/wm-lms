"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  BookOpenIcon,
  ChevronDownIcon,
  CloseIcon,
  ExternalLinkIcon,
  HomeIcon,
  InfoIcon,
  LayersIcon,
  MailIcon,
  MenuIcon,
  NewspaperIcon,
  RouteIcon,
  SparkleIcon,
  TagIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { MenuItem } from "@/lib/types";
import { ThemeToggle } from "@/components/theme-toggle";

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
    ? "flex items-center gap-1.5 whitespace-nowrap rounded-full bg-accent/15 px-3.5 py-1.5 text-base font-semibold text-accent"
    : "flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-base text-muted transition-colors hover:text-foreground";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

// Admin-authored nav items can point off-site (partner pages, docs, etc);
// only absolute URLs qualify -- app routes are always relative paths.
function isExternalHref(href: string | null) {
  return /^https?:\/\//.test(href ?? "");
}

const GO_PREMIUM_HREF = "/premium?from=nav";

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
        <ItemIcon iconKey={item.icon_key} className="hidden h-4 w-4 min-[1400px]:block" />
        {item.label}
        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
          {item.children.map((child) => {
            const external = isExternalHref(child.href);
            return (
              <Link
                key={child.id}
                href={child.href ?? "#"}
                onClick={() => setOpen(false)}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={
                  child.href && isActive(pathname, child.href)
                    ? "flex items-center gap-2 rounded-lg bg-accent/15 px-3 py-2 text-sm font-semibold text-accent"
                    : "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-background hover:text-foreground"
                }
              >
                <ItemIcon iconKey={child.icon_key} className="h-4 w-4" />
                <span className="flex-1">{child.label}</span>
                {external && <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * "Go Premium" in the site menu: a quiet accent link (not a second primary
 * button), shown by the header only while Premium is on for the site and the
 * visitor is logged out or a learner without it.
 */
export function SiteNav({ items, showGoPremium = false }: { items: MenuItem[]; showGoPremium?: boolean }) {
  const pathname = usePathname();

  return (
    <nav className="hidden items-center gap-0.5 xl:flex">
      {items.map((item) => {
        if (item.children.length > 0) {
          return <DropdownItem key={item.id} item={item} pathname={pathname} />;
        }
        const external = isExternalHref(item.href);
        return (
          <Link
            key={item.id}
            href={item.href ?? "#"}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={linkClass(item.href ? isActive(pathname, item.href) : false)}
          >
            <ItemIcon iconKey={item.icon_key} className="hidden h-4 w-4 min-[1400px]:block" />
            {item.label}
            {external && <ExternalLinkIcon className="h-3.5 w-3.5" />}
          </Link>
        );
      })}
      {showGoPremium && (
        <Link
          href={GO_PREMIUM_HREF}
          aria-current={pathname === "/premium" ? "page" : undefined}
          className="ml-1 flex items-center gap-1.5 whitespace-nowrap rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-base font-medium text-foreground transition-colors hover:border-accent hover:bg-accent/20"
        >
          <SparkleIcon className="h-4 w-4 text-accent" />
          {/* Shortened where the inline nav is tight (xl up to 1400px). */}
          <span>
            <span className="hidden min-[1400px]:inline">Go </span>Premium
          </span>
        </Link>
      )}
    </nav>
  );
}

/**
 * Below the `xl` breakpoint the inline nav doesn't fit, so the same
 * admin-managed menu opens as a full-width panel under the header. Logged-out
 * visitors also get Log in / Sign up here, since the header hides Log in and Sign up
 * on narrow screens to make room.
 */
export function MobileNav({
  items,
  loggedIn,
  isStudent = false,
  showGoPremium = false,
}: {
  items: MenuItem[];
  loggedIn: boolean;
  isStudent?: boolean;
  showGoPremium?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState(pathname);

  // Close after navigating (state adjusted during render, not in an effect).
  if (openPath !== pathname) {
    setOpenPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const rowClass = (active: boolean) =>
    active
      ? "flex items-center gap-3 rounded-lg bg-accent/15 px-3 py-3 text-base font-semibold text-accent"
      : "flex items-center gap-3 rounded-lg px-3 py-3 text-base text-foreground transition-colors hover:bg-background";

  function renderLink(item: MenuItem, nested = false) {
    const external = isExternalHref(item.href);
    return (
      <Link
        key={item.id}
        href={item.href ?? "#"}
        onClick={() => setOpen(false)}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={`${rowClass(item.href ? isActive(pathname, item.href) : false)} ${nested ? "pl-10 text-sm" : ""}`}
      >
        <ItemIcon iconKey={item.icon_key} className="h-5 w-5 shrink-0 text-muted" />
        <span className="flex-1">{item.label}</span>
        {external && <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />}
      </Link>
    );
  }

  return (
    <div className="xl:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-background"
      >
        {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
      </button>

      {/* Portaled to <body>: the header's backdrop-blur makes it the containing
          block for position:fixed, which would clip the panel to 64px. */}
      {open && createPortal(
        <div
          id="mobile-nav"
          className="fixed inset-x-0 bottom-0 top-16 z-50 overflow-y-auto overscroll-contain border-t border-border bg-surface px-4 pb-8 pt-3"
        >
          {isStudent && (
            <Link
              href="/student/my-courses"
              onClick={() => setOpen(false)}
              className="mb-2 block rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground"
            >
              My Learning
            </Link>
          )}
          {showGoPremium && (
            <Link
              href={GO_PREMIUM_HREF}
              onClick={() => setOpen(false)}
              aria-current={pathname === "/premium" ? "page" : undefined}
              className="mb-2 flex items-center gap-3 rounded-lg border border-accent/40 bg-accent/10 px-3 py-3 text-base font-medium text-foreground transition-colors hover:bg-accent/20"
            >
              <SparkleIcon className="h-5 w-5 shrink-0 text-accent" />
              <span className="flex-1">Go Premium</span>
              <span aria-hidden="true" className="text-muted">→</span>
            </Link>
          )}
          <nav className="flex flex-col gap-0.5">
            {items.map((item) =>
              item.children.length > 0 ? (
                <div key={item.id} className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-3 px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-muted">
                    {item.label}
                  </div>
                  {item.children.map((child) => renderLink(child, true))}
                </div>
              ) : (
                renderLink(item)
              ),
            )}
          </nav>

          <div className="mt-4 flex items-center justify-between border-t border-border px-3 pt-4 text-sm text-muted sm:hidden">
            Theme
            <ThemeToggle />
          </div>

          {!loggedIn && (
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-6">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-md border border-border px-4 py-2.5 text-center text-sm font-medium text-foreground"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                onClick={() => setOpen(false)}
                className="rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>,
        document.body,
      )}
    </div>
  );
}
