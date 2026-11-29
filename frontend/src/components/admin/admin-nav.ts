import {
  REFERENCE_DATA_TABS,
  GAMIFICATION_TABS,
  SITE_CONTENT_TABS,
  MAIL_TABS,
  CAREERS_TABS,
  COMMUNITY_TABS,
  BOOKINGS_TABS,
  INTEGRATIONS_TABS,
  COMMERCE_TABS,
  COURSES_TABS,
  CLASSROOMS_TABS,
  LEARNING_PATHS_TABS,
  SYSTEM_TABS,
} from "@/components/admin/admin-page-tabs";
import type { AdminNavBadges } from "@/lib/types";

export type AdminNavItem = {
  label: string;
  href: string;
  /** Routes that light this item up: exact match or prefix + "/". Defaults to [href]. */
  activePrefixes?: string[];
  /** Match only the exact href (the Dashboard at /admin). */
  exact?: boolean;
  /** Which AdminNavBadges field drives this item's attention badge. */
  badge?: keyof AdminNavBadges;
  /** Hidden while this area is switched off in Site Features (not being sold). */
  requires?: "live_training";
};

export type AdminNavGroup = { label: string; items: AdminNavItem[] };

/**
 * Admin information architecture. Every route under app/admin must be
 * reachable from here, either directly or via the in-page tab bar of the
 * item whose activePrefixes cover it (see admin-page-tabs.tsx).
 */
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/admin", exact: true },
      { label: "Analytics", href: "/admin/analytics" },
    ],
  },
  {
    label: "Content",
    items: [
      { label: "Courses", href: "/admin/courses", activePrefixes: ["/admin/courses", "/instructor/content"] },
      {
        label: "Learning Paths & Certs",
        href: "/admin/learning-paths",
        activePrefixes: ["/admin/learning-paths", "/admin/certifications"],
      },
      { label: "Mock Tests", href: "/admin/mock-tests" },
      {
        label: "Classrooms & Events",
        href: "/admin/classrooms",
        activePrefixes: ["/admin/classrooms", "/admin/events"],
        requires: "live_training",
      },
      { label: "Blog", href: "/admin/blog" },
      { label: "Ratings & Reviews", href: "/admin/ratings" },
      {
        label: "Certificates & Records",
        href: "/admin/certificates",
        activePrefixes: ["/admin/certificates", "/admin/quiz-attempts", "/admin/tools", "/admin/categories"],
      },
    ],
  },
  {
    label: "Learners",
    items: [
      { label: "Users", href: "/admin/users" },
      { label: "Enrollments", href: "/admin/enrollments" },
      { label: "Premium Members", href: "/admin/premium" },
      { label: "Community", href: "/admin/community", badge: "community_reports" },
      {
        label: "Enquiries & Leads",
        href: "/admin/advisor/enquiries",
        activePrefixes: ["/admin/advisor", "/admin/lead-forms", "/admin/office-hours"],
        badge: "advisor_enquiries",
        requires: "live_training",
      },
      { label: "Course Waitlist", href: "/admin/course-waitlist" },
    ],
  },
  {
    label: "Careers & Sales",
    items: [
      { label: "Jobs & Candidates", href: "/admin/jobs", activePrefixes: ["/admin/jobs", "/admin/candidates"] },
      { label: "Job Feed & Approvals", href: "/admin/job-feed", activePrefixes: ["/admin/job-feed"] },
      { label: "Orders & Revenue", href: "/admin/orders" },
      {
        label: "Premium & Subscriptions",
        href: "/admin/subscriptions",
        activePrefixes: ["/admin/subscriptions", "/admin/subscription-plans"],
      },
    ],
  },
  {
    label: "Engagement",
    items: [
      { label: "Notifications", href: "/admin/notifications" },
      { label: "Newsletter", href: "/admin/newsletter" },
      {
        label: "Gamification",
        href: "/admin/milestones",
        activePrefixes: ["/admin/milestones", "/admin/achievements", "/admin/leaderboard"],
      },
    ],
  },
  {
    label: "Settings",
    items: [
      { label: "All Settings", href: "/admin/settings" },
      { label: "Site Features", href: "/admin/site-features" },
      { label: "AI Models", href: "/admin/ai-models" },
      {
        label: "Website & SEO",
        href: "/admin/homepage",
        activePrefixes: ["/admin/homepage", "/admin/site-menu", "/admin/site-footer", "/admin/seo"],
      },
      { label: "Email", href: "/admin/mail/smtp", activePrefixes: ["/admin/mail"] },
      {
        label: "Integrations",
        href: "/admin/google-contacts",
        activePrefixes: ["/admin/google-contacts", "/admin/google-calendar", "/admin/google-reviews", "/admin/gmail"],
      },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Backups", href: "/admin/backups", badge: "backup_failed" },
      { label: "Error log", href: "/admin/errors", badge: "errors_24h" },
    ],
  },
];

export function isNavItemActive(item: AdminNavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  return (item.activePrefixes ?? [item.href]).some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** Badge text for an item ("3", "99+", "!") or null when there's nothing to flag. */
export function navBadgeText(item: AdminNavItem, badges: AdminNavBadges | null): string | null {
  if (!item.badge || !badges) return null;
  const value = badges[item.badge];
  if (typeof value === "boolean") return value ? "!" : null;
  if (!value) return null;
  return value > 99 ? "99+" : String(value);
}

export type AdminPageEntry = { label: string; href: string; section: string };

/**
 * Every admin destination the command palette can jump to: the nav items
 * plus the pages that only sit behind an in-page tab bar (e.g. "SMTP
 * Settings" under Mail), so settings nested a level down are findable too.
 */
export const ADMIN_PAGE_INDEX: AdminPageEntry[] = [
  ...ADMIN_NAV_GROUPS.flatMap((group) =>
    group.items.map((item) => ({ label: item.label, href: item.href, section: group.label })),
  ),
  ...REFERENCE_DATA_TABS.map((tab) => ({ ...tab, section: "Certificates & Records" })),
  ...GAMIFICATION_TABS.map((tab) => ({ ...tab, section: "Gamification" })),
  ...SITE_CONTENT_TABS.map((tab) => ({ ...tab, section: "Website & SEO" })),
  ...MAIL_TABS.map((tab) => ({ ...tab, section: "Email" })),
  ...CAREERS_TABS.map((tab) => ({ ...tab, section: "Jobs & Candidates" })),
  ...COMMUNITY_TABS.map((tab) => ({ ...tab, section: "Community" })),
  ...BOOKINGS_TABS.map((tab) => ({ ...tab, section: "Enquiries & Leads" })),
  ...INTEGRATIONS_TABS.map((tab) => ({ ...tab, section: "Integrations" })),
  ...COMMERCE_TABS.map((tab) => ({ ...tab, section: "Commerce" })),
  ...COURSES_TABS.map((tab) => ({ ...tab, section: "Courses" })),
  ...CLASSROOMS_TABS.map((tab) => ({ ...tab, section: "Classrooms & Events" })),
  ...LEARNING_PATHS_TABS.map((tab) => ({ ...tab, section: "Learning Paths & Certs" })),
  ...SYSTEM_TABS.map((tab) => ({ ...tab, section: "System" })),
  { label: "Subscription Plans", href: "/admin/subscriptions?tab=plans", section: "Commerce" },
  { label: "Premium Career plan & prices", href: "/admin/subscriptions?tab=plans", section: "Premium & Subscriptions" },
  { label: "Import mock test questions", href: "/admin/mock-tests#import", section: "Mock Tests" },
  { label: "New course", href: "/instructor/courses/new", section: "Create" },
  { label: "New blog post", href: "/admin/blog/new", section: "Create" },
  { label: "New user", href: "/admin/users/new", section: "Create" },
].filter((entry, index, all) => all.findIndex((e) => e.href === entry.href) === index);
