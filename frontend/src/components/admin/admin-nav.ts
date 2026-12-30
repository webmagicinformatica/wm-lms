import {
  REFERENCE_DATA_TABS,
  GAMIFICATION_TABS,
  CAREERS_TABS,
  COMMUNITY_TABS,
  BOOKINGS_TABS,
  COURSES_TABS,
  CLASSROOMS_TABS,
  LEARNING_PATHS_TABS,
  RATINGS_TABS,
} from "@/components/admin/admin-page-tabs";
import { PREMIUM_TABS } from "@/app/admin/premium/premium-shared";
import { SETTINGS_HUB, SETTINGS_ROUTE_PREFIXES } from "@/components/admin/admin-settings-hub";
import type { AdminNavBadges } from "@/lib/types";

/** A switchable area (Site features) whose admin surface is hidden while it's off. */
export type AdminArea = "live_training";

export type AdminNavItem = {
  label: string;
  href: string;
  /** Routes that light this item up: exact match or prefix + "/". Defaults to [href]. */
  activePrefixes?: string[];
  /** Routes under activePrefixes that belong to another item (Courses per page → Settings). */
  excludePrefixes?: string[];
  /** Match only the exact href (the Dashboard at /admin). */
  exact?: boolean;
  /** AdminNavBadges field(s) that drive this item's attention badge. */
  badge?: keyof AdminNavBadges | (keyof AdminNavBadges)[];
  /** Where the item links while its badge shows (the queue the badge counts). Defaults to href. */
  badgeHref?: string;
  /** Hidden while this area is switched off in Site features (not being sold). */
  requires?: AdminArea;
};

export type AdminNavGroup = { label: string; items: AdminNavItem[] };

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Admin information architecture (Blueprint P3-03). Every route under
 * app/admin must light up exactly one item here, either directly or via the
 * in-page tab bar of the item whose activePrefixes cover it (see
 * admin-page-tabs.tsx). Every settings page lives in the Settings hub
 * (admin-settings-hub.ts) behind the single "Settings" item.
 */
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", exact: true },
      { label: "Analytics", href: "/admin/analytics" },
      { label: "Website traffic", href: "/admin/traffic" },
    ],
  },
  {
    label: "Learning",
    items: [
      {
        label: "Courses",
        href: "/admin/courses",
        activePrefixes: ["/admin/courses", "/instructor/content", "/admin/course-studio"],
        excludePrefixes: ["/admin/courses/settings", "/admin/course-studio/settings"],
      },
      { label: "Mock Tests", href: "/admin/mock-tests" },
      {
        label: "Paths & Certifications",
        href: "/admin/learning-paths",
        activePrefixes: ["/admin/learning-paths", "/admin/certifications"],
      },
      {
        label: "Classrooms & Events",
        href: "/admin/classrooms",
        activePrefixes: ["/admin/classrooms", "/admin/events"],
        requires: "live_training",
      },
      { label: "Blog", href: "/admin/blog" },
      {
        label: "Ratings & Reviews",
        href: "/admin/ratings",
        badge: "course_reviews_pending",
        badgeHref: "/admin/ratings/courses?status=PENDING",
      },
      {
        label: "Certificates & Records",
        href: "/admin/certificates",
        activePrefixes: ["/admin/certificates", "/admin/quiz-attempts", "/admin/tools", "/admin/categories"],
      },
      {
        label: "Gamification",
        href: "/admin/milestones",
        activePrefixes: ["/admin/milestones", "/admin/achievements", "/admin/leaderboard"],
      },
    ],
  },
  {
    label: "Learners",
    items: [
      { label: "Users", href: "/admin/users" },
      { label: "Enrollments", href: "/admin/enrollments" },
      { label: "Community", href: "/admin/community", badge: "community_reports" },
      { label: "Newsletter", href: "/admin/newsletter" },
      { label: "Course Waitlist", href: "/admin/course-waitlist" },
      {
        label: "Enquiries & Leads",
        href: "/admin/advisor/enquiries",
        activePrefixes: ["/admin/advisor", "/admin/lead-forms", "/admin/office-hours"],
        badge: "advisor_enquiries",
        requires: "live_training",
      },
    ],
  },
  {
    label: "Revenue",
    items: [
      {
        label: "Premium",
        href: "/admin/premium",
        activePrefixes: ["/admin/premium", "/admin/subscriptions", "/admin/subscription-plans"],
      },
      { label: "Orders", href: "/admin/orders" },
    ],
  },
  {
    label: "Careers",
    items: [
      { label: "Jobs", href: "/admin/jobs", activePrefixes: ["/admin/jobs", "/admin/candidates"] },
      { label: "Job Feed & Approvals", href: "/admin/job-feed" },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        label: "Settings",
        href: "/admin/settings",
        activePrefixes: SETTINGS_ROUTE_PREFIXES,
        badge: ["backup_failed", "errors_24h"],
      },
    ],
  },
];

export function isNavItemActive(item: AdminNavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  if (item.excludePrefixes?.some((prefix) => matchesPrefix(pathname, prefix))) return false;
  return (item.activePrefixes ?? [item.href]).some((prefix) => matchesPrefix(pathname, prefix));
}

/** Nav groups without the items of switched-off areas (and without groups left empty). */
export function visibleNavGroups(liveTraining: boolean): AdminNavGroup[] {
  return ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.requires !== "live_training" || liveTraining),
  })).filter((group) => group.items.length > 0);
}

/** The badge fields on this item that currently flag something. */
export function activeBadgeKeys(item: AdminNavItem, badges: AdminNavBadges | null): (keyof AdminNavBadges)[] {
  if (!item.badge || !badges) return [];
  const keys = Array.isArray(item.badge) ? item.badge : [item.badge];
  return keys.filter((key) => Boolean(badges[key]));
}

/**
 * Badge text for an item ("3", "99+", "!") or null when there's nothing to
 * flag. A failed check (boolean field) shows "!"; counts are added up.
 */
export function navBadgeText(item: AdminNavItem, badges: AdminNavBadges | null): string | null {
  const keys = activeBadgeKeys(item, badges);
  if (!badges || keys.length === 0) return null;
  if (keys.some((key) => typeof badges[key] === "boolean")) return "!";
  const total = keys.reduce((sum, key) => sum + Number(badges[key]), 0);
  return total > 99 ? "99+" : String(total);
}

export type AdminPageEntry = { label: string; href: string; section: string; requires?: AdminArea };

const LIVE = { requires: "live_training" as const };

/**
 * Every admin destination the command palette can jump to, each page once:
 * the sidebar items, every Settings-hub link, the pages that only sit behind
 * an area's in-page tab bar, and a few shortcuts. The first entry for a URL
 * wins, so a page keeps its sidebar or hub name.
 */
export const ADMIN_PAGE_INDEX: AdminPageEntry[] = [
  ...ADMIN_NAV_GROUPS.flatMap((group) =>
    group.items.map((item) => ({ label: item.label, href: item.href, section: group.label, requires: item.requires })),
  ),
  ...SETTINGS_HUB.flatMap((card) =>
    card.links.map((link) => ({ label: link.label, href: link.href, section: `Settings · ${card.title}` })),
  ),
  ...COURSES_TABS.map((tab) => ({ ...tab, section: "Learning · Courses" })),
  ...LEARNING_PATHS_TABS.map((tab) => ({ ...tab, section: "Learning · Paths & Certifications" })),
  ...RATINGS_TABS.map((tab) => ({ ...tab, section: "Learning · Ratings & Reviews" })),
  ...CLASSROOMS_TABS.map((tab) => ({ ...tab, ...LIVE, section: "Learning · Classrooms & Events" })),
  ...REFERENCE_DATA_TABS.map((tab) => ({ ...tab, section: "Learning · Certificates & Records" })),
  ...GAMIFICATION_TABS.map((tab) => ({ ...tab, section: "Learning · Gamification" })),
  ...COMMUNITY_TABS.map((tab) => ({ ...tab, section: "Learners · Community" })),
  ...BOOKINGS_TABS.map((tab) => ({ ...tab, ...LIVE, section: "Learners · Enquiries & Leads" })),
  ...CAREERS_TABS.map((tab) => ({ ...tab, section: "Careers" })),
  ...PREMIUM_TABS.map((tab) => ({ ...tab, section: "Revenue · Premium" })),
  { label: "Import mock test questions", href: "/admin/mock-tests#import", section: "Learning · Mock Tests" },
  { label: "New course", href: "/instructor/courses/new", section: "Create" },
  { label: "New course with AI", href: "/instructor/courses/new?ai=1", section: "Create" },
  { label: "New blog post", href: "/admin/blog/new", section: "Create" },
  { label: "New user", href: "/admin/users/new", section: "Create" },
].filter((entry, index, all) => all.findIndex((e) => e.href === entry.href) === index);
