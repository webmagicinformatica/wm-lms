"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  BookOpenIcon,
  BriefcaseIcon,
  ChatIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  CloseIcon,
  ExternalLinkIcon,
  FileTextIcon,
  GraduationCapIcon,
  HomeIcon,
  InfoIcon,
  LayersIcon,
  MailIcon,
  MenuIcon,
  NewspaperIcon,
  QuizIcon,
  RouteIcon,
  SparkleIcon,
  TagIcon,
  TrophyIcon,
  UsersIcon,
} from "@/components/ui/icons";
import type { LearnColumn, LearnLink, LearnMenu, LearnPanel } from "@/lib/site-menu";
import { MenuItem } from "@/lib/types";
import { ThemeToggle } from "@/components/theme-toggle";
import { CourseBanner } from "@/components/course-banner";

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

const COLUMN_ICON: Record<LearnColumn["id"], typeof HomeIcon> = {
  courses: LayersIcon,
  "career-tracks": BriefcaseIcon,
  certifications: TrophyIcon,
  "learning-paths": RouteIcon,
};

/** Premium Career tools, as sold on /premium (keep in step with its feature list). */
const PREMIUM_PERKS = [
  { icon: BriefcaseIcon, label: "Jobs matched to your skills" },
  { icon: FileTextIcon, label: "AI CV builder, tailored per job" },
  { icon: ChatIcon, label: "AI mock interviews per role" },
  { icon: QuizIcon, label: "Every certification mock test" },
];

const CAREER_TOOLS = [
  { icon: BriefcaseIcon, label: "Jobs for you", href: "/student/career" },
  { icon: FileTextIcon, label: "CV Builder", href: "/student/cv" },
  { icon: CheckCircleIcon, label: "Applications", href: "/student/applications" },
  { icon: ChatIcon, label: "Mock interviews", href: "/student/interviews" },
];

const pill =
  "flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent";
const linkClass = (active: boolean) =>
  active ? `${pill} bg-accent/15 font-semibold text-foreground` : `${pill} text-muted hover:text-foreground`;

const premiumLinkClass = `${pill} ml-1 border border-accent/40 bg-accent/10 font-medium text-foreground hover:border-accent hover:bg-accent/20`;

function isActive(pathname: string, href: string) {
  const path = href.split(/[?#]/)[0];
  return path === "/" ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
}

// Admin-authored nav items can point off-site (partner pages, docs, etc);
// only absolute URLs qualify -- app routes are always relative paths.
function isExternalHref(href: string | null) {
  return /^https?:\/\//.test(href ?? "");
}

function externalProps(href: string | null) {
  return isExternalHref(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

function ItemIcon({ iconKey, className }: { iconKey: string | null; className: string }) {
  const Icon = iconKey ? ICON_MAP[iconKey] : undefined;
  return Icon ? <Icon className={className} /> : null;
}

/** Closes a popup on outside click and on Escape (returning focus to its button). */
function useDismiss(open: boolean, close: () => void, root: React.RefObject<HTMLElement | null>, button: React.RefObject<HTMLButtonElement | null>) {
  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (root.current && !root.current.contains(event.target as Node)) close();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
        button.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, root, button]);
}

/**
 * Cover tile for a course or track row: its picture through next/image (a
 * ~96px file, not the full cover), else the same seeded colour cover its
 * card uses on /courses and /learning-paths. `load` false renders an empty
 * tile of the same size, so the closed desktop panel downloads nothing.
 */
function NavThumb({ link, size, load = true }: { link: LearnLink; size: "md" | "sm"; load?: boolean }) {
  const box = `${size === "md" ? "h-11 w-11" : "h-9 w-9"} relative shrink-0 overflow-hidden rounded-lg ring-1 ring-border`;
  if (!load) return <span aria-hidden="true" className={`${box} block bg-background`} />;
  return (
    <CourseBanner
      thumbnailUrl={link.image ?? null}
      seed={link.seed ?? link.label}
      sizes={size === "md" ? "44px" : "36px"}
      alt=""
      className={box}
    />
  );
}

function MegaLink({ link, onNavigate, loadImages }: { link: LearnLink; onNavigate: () => void; loadImages: boolean }) {
  const base =
    "group flex rounded-lg outline-none transition-colors hover:bg-background focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-accent";
  if (link.image !== undefined) {
    return (
      <Link href={link.href} onClick={onNavigate} title={link.label} className={`${base} items-start gap-3 px-2 py-2`}>
        <NavThumb link={link} size="md" load={loadImages} />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="line-clamp-2 text-sm font-medium leading-snug text-foreground">{link.label}</span>
          {link.summary && <span className="line-clamp-2 text-xs leading-snug text-muted">{link.summary}</span>}
        </span>
      </Link>
    );
  }
  return (
    <Link href={link.href} onClick={onNavigate} title={link.label} className={`${base} items-center justify-between gap-3 px-2.5 py-1.5`}>
      <span className="flex min-w-0 flex-col">
        <span className="line-clamp-2 text-sm leading-snug text-foreground">{link.label}</span>
        {link.summary && <span className="line-clamp-1 text-xs text-muted">{link.summary}</span>}
      </span>
      {link.count !== undefined && (
        <span className="shrink-0 rounded-full bg-background px-2 py-0.5 text-xs tabular-nums text-muted transition-colors group-hover:bg-surface">
          {link.count}
        </span>
      )}
    </Link>
  );
}

function MegaColumn({ column, onNavigate, loadImages }: { column: LearnColumn; onNavigate: () => void; loadImages: boolean }) {
  const Icon = COLUMN_ICON[column.id];
  const headingId = `learn-col-${column.id}`;
  // Columns with cover tiles (career tracks, popular courses) get more room for their titles.
  const wide = column.links.some((l) => l.image !== undefined);
  return (
    <section aria-labelledby={headingId} className={`flex min-w-0 flex-col ${wide ? "flex-[1.4]" : "flex-1"}`}>
      <div className="flex items-center gap-2.5 px-2.5">
        {/* Icon tile only where the columns have room for it next to the title. */}
        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-foreground min-[1400px]:flex">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          {/* Not a heading: the panel is in every page's HTML, before its <h1>. */}
          <p id={headingId} className="text-sm font-semibold text-foreground">
            {column.title}
          </p>
          <p className="text-xs text-muted">{column.blurb}</p>
        </div>
      </div>
      <ul className="mt-3 flex flex-col gap-0.5">
        {column.links.map((link) => (
          <li key={link.href}>
            <MegaLink link={link} onNavigate={onNavigate} loadImages={loadImages} />
          </li>
        ))}
      </ul>
      {column.feature && (
        <Link
          href={column.feature.href}
          onClick={onNavigate}
          className="mt-2 flex items-start gap-2.5 rounded-xl border border-accent/30 bg-accent/5 px-3 py-2.5 outline-none transition-colors hover:border-accent/60 hover:bg-accent/10 focus-visible:ring-2 focus-visible:ring-accent"
        >
          <QuizIcon className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
          <span className="flex min-w-0 flex-col">
            <span className="text-sm font-semibold text-foreground">{column.feature.label}</span>
            {column.feature.summary && <span className="text-xs text-muted">{column.feature.summary}</span>}
          </span>
        </Link>
      )}
      <Link
        href={column.all.href}
        onClick={onNavigate}
        className="mt-2 inline-flex items-center gap-1 self-start rounded-md px-2.5 py-1 text-sm font-semibold text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
      >
        {column.all.label}
        <span aria-hidden="true" className="text-accent">
          →
        </span>
      </Link>
    </section>
  );
}

function PremiumPanel({ panel, onNavigate, compact = false }: { panel: Exclude<LearnPanel, null>; onNavigate: () => void; compact?: boolean }) {
  if (panel.kind === "member") {
    return (
      <div className="flex flex-col rounded-2xl border border-border bg-background p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
          <SparkleIcon className="h-3.5 w-3.5 text-accent" /> Your career tools
        </p>
        <ul className="mt-2 flex flex-col gap-0.5">
          {CAREER_TOOLS.map(({ icon: Icon, label, href }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-foreground outline-none transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Icon className="h-4 w-4 shrink-0 text-muted" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="relative flex flex-col overflow-hidden rounded-2xl border border-accent/40 bg-gradient-to-br from-accent/20 via-accent/5 to-surface p-5">
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/20 blur-2xl" />
      <p className="relative flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground">
        <SparkleIcon className="h-4 w-4 text-accent" /> Premium Career
      </p>
      <p className="relative mt-2 text-base font-semibold leading-snug text-foreground">
        Turn what you learn into a job offer.
      </p>
      {!compact && (
        <ul className="relative mt-3 flex flex-col gap-2">
          {PREMIUM_PERKS.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2 text-sm text-muted">
              <Icon className="h-4 w-4 shrink-0 text-foreground/70" />
              {label}
            </li>
          ))}
        </ul>
      )}
      <div className={`relative mt-auto flex gap-3 pt-4 ${compact ? "items-center justify-between" : "flex-col"}`}>
        {panel.price && <span className="text-xs text-muted">From {panel.price}</span>}
        <Link
          href={panel.href}
          onClick={onNavigate}
          className="whitespace-nowrap rounded-md bg-accent px-4 py-2 text-center text-sm font-semibold text-accent-foreground outline-none transition-colors hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-foreground"
        >
          Get Premium
        </Link>
      </div>
    </div>
  );
}

/**
 * "Learn" as a mega menu (disclosure pattern): the button toggles a panel
 * that spans the header, laid out by goal. Opens on click/Enter/Space, or
 * after a short hover with a mouse; closes on Escape (focus returns to the
 * button), outside click, focus leaving it, or navigating. The panel stays in
 * the DOM while closed (hidden with `invisible`) so crawlers see the links.
 */
function LearnMegaMenu({ menu, pathname }: { menu: LearnMenu; pathname: string }) {
  const [open, setOpen] = useState(false);
  // Cover images only mount once the menu is first opened or hovered, so
  // the closed (laid-out but invisible) panel doesn't download them on
  // every page view. Links and text stay in the DOM for crawlers.
  const [hasOpened, setHasOpened] = useState(false);
  const [openPath, setOpenPath] = useState(pathname);
  const openedByHover = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  if (openPath !== pathname) {
    setOpenPath(pathname);
    setOpen(false);
  }
  if (open && !hasOpened) setHasOpened(true);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const close = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setOpen(false);
  }, []);
  useDismiss(open, close, root, button);
  useEffect(() => clearTimer, []);

  // Hover intent: a mouse resting ~150 ms opens; leaving for ~250 ms closes,
  // so crossing a gap or brushing past doesn't flicker the panel.
  function onPointerEnter(event: React.PointerEvent) {
    if (event.pointerType !== "mouse") return;
    clearTimer();
    // Start fetching covers during the hover-intent delay.
    setHasOpened(true);
    if (!open) {
      timer.current = setTimeout(() => {
        openedByHover.current = true;
        setOpen(true);
      }, 150);
    }
  }
  function onPointerLeave(event: React.PointerEvent) {
    if (event.pointerType !== "mouse") return;
    clearTimer();
    if (open) timer.current = setTimeout(() => setOpen(false), 250);
  }

  function onClick() {
    clearTimer();
    // A click right after hover-open shouldn't snap it shut.
    if (open && openedByHover.current) {
      openedByHover.current = false;
      return;
    }
    openedByHover.current = false;
    setOpen((o) => !o);
  }

  function onButtonKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      // Panel is always mounted; wait a frame for it to become visible.
      requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`#${CSS.escape(panelId)} a`)?.focus());
    }
  }

  function onBlur(event: React.FocusEvent) {
    if (open && !root.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
  }

  const active = ["/courses", "/learning-paths", "/career-tracks", "/certifications", "/mock-tests"].some((p) =>
    isActive(pathname, p),
  );
  const columns = menu.columns;

  return (
    <div ref={root} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} onBlur={onBlur}>
      <button
        ref={button}
        type="button"
        onClick={onClick}
        onKeyDown={onButtonKeyDown}
        aria-expanded={open}
        aria-controls={panelId}
        className={linkClass(active || open)}
      >
        <BookOpenIcon className="hidden h-4 w-4 min-[1400px]:block" />
        Learn
        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {/* Positioned against the sticky <header>, so it spans the full width. */}
      <div
        id={panelId}
        // Visible at once when opening (so Tab can enter it straight away);
        // hidden only after the fade when closing.
        className={`absolute inset-x-0 top-full z-50 border-b border-border bg-surface shadow-2xl shadow-black/10 duration-150 motion-reduce:transition-none ${
          open
            ? "visible translate-y-0 opacity-100 transition-[opacity,transform]"
            : "invisible -translate-y-1 opacity-0 transition-[opacity,transform,visibility]"
        }`}
      >
        <div className={`mx-auto grid w-full max-w-7xl gap-6 px-6 py-6 ${menu.panel ? "grid-cols-[minmax(0,1fr)_17rem]" : "grid-cols-1"}`}>
          <div className="flex gap-5">
            {columns.map((column) => (
              <MegaColumn key={column.id} column={column} onNavigate={close} loadImages={hasOpened} />
            ))}
          </div>
          {menu.panel && <PremiumPanel panel={menu.panel} onNavigate={close} />}
        </div>
      </div>
    </div>
  );
}

/** An admin-made dropdown (other than Learn) in the top bar. */
function DropdownItem({ item, pathname }: { item: MenuItem; pathname: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, root, button);

  const active = item.children.some((child) => child.href && isActive(pathname, child.href));

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        if (!root.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className={linkClass(active)}
      >
        <ItemIcon iconKey={item.icon_key} className="hidden h-4 w-4 min-[1400px]:block" />
        {item.label}
        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute left-0 top-full z-50 mt-2 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
      >
        {item.children.map((child) => (
          <Link
            key={child.id}
            href={child.href ?? "#"}
            onClick={close}
            {...externalProps(child.href)}
            className={
              child.href && isActive(pathname, child.href)
                ? "flex items-center gap-2 rounded-lg bg-accent/15 px-3 py-2 text-sm font-semibold text-foreground"
                : "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-background hover:text-foreground"
            }
          >
            <ItemIcon iconKey={child.icon_key} className="h-4 w-4" />
            <span className="flex-1">{child.label}</span>
            {isExternalHref(child.href) && <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />}
          </Link>
        ))}
      </div>
    </div>
  );
}

export type SiteNavProps = {
  /** Generated Learn mega menu (catalog data + Premium/member panel). */
  learn: LearnMenu;
  /** Admin Site Menu items kept in the top bar (lib/site-menu.ts). */
  topLinks: MenuItem[];
  jobsLabel: string;
  /** /jobs for signed-in users, /jobs/locked (public Premium teaser) for visitors; null hides Jobs (P6-26). */
  jobsHref: string | null;
  /** Premium link: visitors and free learners only, while Premium is on. */
  premiumHref: string | null;
  /** Built-in Mock tests link (null when mock tests are switched off). */
  mockTestsHref: string | null;
};

/**
 * Desktop (xl+) site menu: Learn ▾ (mega menu), Mock tests, Jobs, the
 * admin's top links (Blog, Community...), then Premium last. How the admin Site Menu maps onto
 * this is documented in lib/site-menu.ts.
 */
export function SiteNav({ learn, topLinks, jobsLabel, jobsHref, premiumHref, mockTestsHref }: SiteNavProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
      {learn.columns.length > 0 && <LearnMegaMenu menu={learn} pathname={pathname} />}
      {mockTestsHref && (
        <Link
          href={mockTestsHref}
          className={linkClass(isActive(pathname, mockTestsHref))}
          aria-current={isActive(pathname, mockTestsHref) ? "page" : undefined}
        >
          <QuizIcon className="hidden h-4 w-4 min-[1400px]:block" />
          Mock tests
        </Link>
      )}
      {jobsHref && (
        <Link href={jobsHref} className={linkClass(isActive(pathname, "/jobs"))} aria-current={isActive(pathname, "/jobs") ? "page" : undefined}>
          <BriefcaseIcon className="hidden h-4 w-4 min-[1400px]:block" />
          {jobsLabel}
        </Link>
      )}
      {topLinks.map((item) => {
        if (item.children.length > 0) {
          return <DropdownItem key={item.id} item={item} pathname={pathname} />;
        }
        const active = item.href ? isActive(pathname, item.href) : false;
        return (
          <Link
            key={item.id}
            href={item.href ?? "#"}
            {...externalProps(item.href)}
            aria-current={active ? "page" : undefined}
            className={linkClass(active)}
          >
            <ItemIcon iconKey={item.icon_key} className="hidden h-4 w-4 min-[1400px]:block" />
            {item.label}
            {isExternalHref(item.href) && <ExternalLinkIcon className="h-3.5 w-3.5" />}
          </Link>
        );
      })}
      {/* Premium goes last (owner, 30 Nov). */}
      {premiumHref && (
        <Link
          href={premiumHref}
          aria-current={pathname === "/premium" ? "page" : undefined}
          className={premiumLinkClass}
        >
          <SparkleIcon className="h-4 w-4 text-accent" />
          Premium
        </Link>
      )}
    </nav>
  );
}

/** One collapsible group in the phone menu. */
function AccordionSection({
  id,
  title,
  icon: Icon,
  meta,
  children,
}: {
  id: string;
  title: string;
  icon: typeof HomeIcon;
  meta?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = `mobile-nav-${id}`;
  return (
    <div className="rounded-xl">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-base text-foreground outline-none transition-colors hover:bg-background focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Icon className="h-5 w-5 shrink-0 text-muted" />
        <span className="flex-1 font-medium">{title}</span>
        {meta && <span className="text-xs tabular-nums text-muted">{meta}</span>}
        <ChevronDownIcon className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={panelId} hidden={!open} className="pb-2 pl-11 pr-1">
        {children}
      </div>
    </div>
  );
}

/**
 * Below `xl` the same menu opens as a full-height panel under the header:
 * My Learning (learners), the Premium offer (visitors and free learners), the
 * Learn groups as an accordion, Jobs and the admin's top links, then the
 * items that moved to the footer. Logged-out visitors also get Log in /
 * Sign up here, since the header hides them on narrow screens.
 */
export function MobileNav({
  learn,
  topLinks,
  jobsLabel,
  jobsHref,
  premiumHref,
  mockTestsHref,
  moved,
  loggedIn,
  isStudent = false,
  signupsOpen = true,
}: SiteNavProps & {
  /** P6-23: hide "Sign up" while new sign-ups are switched off. */
  signupsOpen?: boolean;
  /** Admin items shown in the footer on desktop (About, Contact...). */
  moved: MenuItem[];
  loggedIn: boolean;
  isStudent?: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState(pathname);
  const button = useRef<HTMLButtonElement>(null);

  // Close after navigating (state adjusted during render, not in an effect).
  if (openPath !== pathname) {
    setOpenPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const done = () => setOpen(false);
  const rowClass = (active: boolean) =>
    `flex items-center gap-3 rounded-lg px-3 py-3 text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent ${
      active ? "bg-accent/15 font-semibold text-foreground" : "text-foreground hover:bg-background"
    }`;
  const subLinkClass =
    "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground outline-none transition-colors hover:bg-background focus-visible:ring-2 focus-visible:ring-accent";

  function renderLink(item: MenuItem) {
    const active = item.href ? isActive(pathname, item.href) : false;
    return (
      <Link
        key={item.id}
        href={item.href ?? "#"}
        onClick={done}
        {...externalProps(item.href)}
        aria-current={active ? "page" : undefined}
        className={rowClass(active)}
      >
        <ItemIcon iconKey={item.icon_key} className="h-5 w-5 shrink-0 text-muted" />
        <span className="flex-1">{item.label}</span>
        {isExternalHref(item.href) && <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />}
      </Link>
    );
  }

  return (
    <div className="xl:hidden">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex h-9 w-9 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-background focus-visible:ring-2 focus-visible:ring-accent"
      >
        {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
      </button>

      {/* Portaled to <body>: the header's backdrop-blur makes it the containing
          block for position:fixed, which would clip the panel to 64px. */}
      {open &&
        createPortal(
          <div
            id="mobile-nav"
            className="fixed inset-x-0 bottom-0 top-16 z-50 overflow-y-auto overscroll-contain border-t border-border bg-surface px-4 pb-10 pt-3"
          >
            {isStudent && (
              <Link
                href="/student/my-courses"
                onClick={done}
                className="mb-3 flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground"
              >
                <GraduationCapIcon className="h-4 w-4" />
                My Learning
              </Link>
            )}

            {premiumHref && learn.panel?.kind === "upsell" && (
              <div className="mb-3">
                <PremiumPanel panel={{ ...learn.panel, href: "/premium?from=nav-mobile" }} onNavigate={done} compact />
              </div>
            )}

            <nav aria-label="Main" className="flex flex-col gap-0.5">
              {learn.columns.length > 0 && (
                <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted">Learn</p>
              )}
              {learn.columns.map((column) => (
                <AccordionSection
                  key={column.id}
                  id={column.id}
                  title={column.title}
                  icon={COLUMN_ICON[column.id]}
                >
                  <ul className="flex flex-col gap-0.5">
                    {column.links.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} onClick={done} title={link.label} className={subLinkClass}>
                          {link.image !== undefined && <NavThumb link={link} size="sm" />}
                          <span className="line-clamp-2 min-w-0 flex-1 leading-snug">{link.label}</span>
                          {link.count !== undefined && (
                            <span className="rounded-full bg-background px-2 py-0.5 text-xs tabular-nums text-muted">
                              {link.count}
                            </span>
                          )}
                        </Link>
                      </li>
                    ))}
                    {column.feature && (
                      <li>
                        <Link href={column.feature.href} onClick={done} className={`${subLinkClass} font-semibold`}>
                          <span className="flex items-center gap-2">
                            <QuizIcon className="h-4 w-4 text-muted" />
                            {column.feature.label}
                          </span>
                        </Link>
                      </li>
                    )}
                    <li>
                      <Link href={column.all.href} onClick={done} className={`${subLinkClass} font-semibold`}>
                        <span>
                          {column.all.label} <span aria-hidden="true" className="text-accent">→</span>
                        </span>
                      </Link>
                    </li>
                  </ul>
                </AccordionSection>
              ))}
              {learn.panel?.kind === "member" && (
                <AccordionSection id="career-tools" title="Your career tools" icon={SparkleIcon}>
                  <ul className="flex flex-col gap-0.5">
                    {CAREER_TOOLS.map(({ icon: Icon, label, href }) => (
                      <li key={href}>
                        <Link href={href} onClick={done} className={subLinkClass}>
                          <span className="flex items-center gap-2">
                            <Icon className="h-4 w-4 text-muted" />
                            {label}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </AccordionSection>
              )}

              <div className="my-2 border-t border-border" />

              {mockTestsHref && (
                <Link
                  href={mockTestsHref}
                  onClick={done}
                  aria-current={isActive(pathname, mockTestsHref) ? "page" : undefined}
                  className={rowClass(isActive(pathname, mockTestsHref))}
                >
                  <QuizIcon className="h-5 w-5 shrink-0 text-muted" />
                  <span className="flex-1">Mock tests</span>
                </Link>
              )}
              {jobsHref && (
                <Link
                  href={jobsHref}
                  onClick={done}
                  aria-current={isActive(pathname, "/jobs") ? "page" : undefined}
                  className={rowClass(isActive(pathname, "/jobs"))}
                >
                  <BriefcaseIcon className="h-5 w-5 shrink-0 text-muted" />
                  <span className="flex-1">{jobsLabel}</span>
                </Link>
              )}
              {topLinks.map((item) =>
                item.children.length > 0 ? (
                  <AccordionSection key={item.id} id={item.id} title={item.label} icon={ICON_MAP[item.icon_key ?? ""] ?? LayersIcon}>
                    <ul className="flex flex-col gap-0.5">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <Link href={child.href ?? "#"} onClick={done} {...externalProps(child.href)} className={subLinkClass}>
                            <span>{child.label}</span>
                            {isExternalHref(child.href) && <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </AccordionSection>
                ) : (
                  renderLink(item)
                ),
              )}
            </nav>

            {moved.length > 0 && (
              <nav aria-label="More" className="mt-3 flex flex-wrap gap-x-1 gap-y-1 border-t border-border px-1 pt-3">
                {moved.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href ?? "#"}
                    onClick={done}
                    {...externalProps(item.href)}
                    className="rounded-md px-2 py-1.5 text-sm text-muted outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            )}

            <div className="mt-3 flex items-center justify-between border-t border-border px-3 pt-4 text-sm text-muted sm:hidden">
              Theme
              <ThemeToggle />
            </div>

            {!loggedIn && (
              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-6">
                <Link
                  href="/login"
                  onClick={done}
                  className="rounded-md border border-border px-4 py-2.5 text-center text-sm font-medium text-foreground"
                >
                  Log in
                </Link>
                {signupsOpen && (
                  <Link
                    href="/signup"
                    onClick={done}
                    className="rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground"
                  >
                    Sign up
                  </Link>
                )}
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
