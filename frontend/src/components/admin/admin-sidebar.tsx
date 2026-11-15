"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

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

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/admin" },
      { label: "Analytics", href: "/admin/analytics" },
      { label: "Users", href: "/admin/users" },
      { label: "Site Features", href: "/admin/site-features" },
      { label: "Notifications", href: "/admin/notifications" },
      { label: "Course Waitlist", href: "/admin/course-waitlist" },
      { label: "Community", href: "/admin/community" },
    ],
  },
  {
    label: "Catalog",
    items: [
      {
        label: "All Courses",
        href: "/admin/courses",
        activePrefixes: ["/admin/courses", "/instructor/content"],
      },
      {
        label: "Classrooms",
        href: "/admin/classrooms",
        activePrefixes: ["/admin/classrooms", "/admin/events"],
      },
      {
        label: "Learning Paths",
        href: "/admin/learning-paths",
        activePrefixes: ["/admin/learning-paths", "/admin/certifications"],
      },
      { label: "Blog", href: "/admin/blog" },
      { label: "Newsletter Subscribers", href: "/admin/newsletter" },
      {
        label: "Reference & Records",
        href: "/admin/certificates",
        activePrefixes: ["/admin/certificates", "/admin/quiz-attempts", "/admin/tools", "/admin/categories"],
      },
    ],
  },
  {
    label: "More",
    hideHeader: true,
    items: [
      {
        label: "Commerce",
        href: "/admin/enrollments",
        activePrefixes: ["/admin/enrollments", "/admin/orders", "/admin/subscriptions"],
      },
      {
        label: "Bookings",
        href: "/admin/lead-forms",
        activePrefixes: ["/admin/lead-forms", "/admin/office-hours", "/admin/advisor"],
      },
      {
        label: "Jobs",
        href: "/admin/jobs",
        activePrefixes: ["/admin/jobs", "/admin/candidates"],
      },
      {
        label: "Gamification",
        href: "/admin/milestones",
        activePrefixes: ["/admin/milestones", "/admin/achievements", "/admin/leaderboard"],
      },
      {
        label: "Integrations",
        href: "/admin/google-contacts",
        activePrefixes: [
          "/admin/google-contacts",
          "/admin/google-calendar",
          "/admin/google-reviews",
          "/admin/gmail",
        ],
      },
      {
        label: "Site Content",
        href: "/admin/homepage",
        activePrefixes: ["/admin/homepage", "/admin/site-menu", "/admin/site-footer", "/admin/seo"],
      },
      {
        label: "Mail",
        href: "/admin/mail/smtp",
        activePrefixes: ["/admin/mail/smtp", "/admin/mail/triggers", "/admin/mail/logs"],
      },
      {
        label: "System",
        href: "/admin/backups",
        activePrefixes: ["/admin/backups", "/admin/errors"],
      },
    ],
  },
];

// Flattened index of every destination reachable from the sidebar, including
// pages only reachable via an in-page tab bar (e.g. "SMTP Settings" lives
// under the "Mail" nav item) -- so search can find settings/options nested
// a level below the top-level menu items.
const SEARCH_INDEX: { label: string; href: string; section?: string }[] = [
  ...NAV_GROUPS.flatMap((group) => group.items.map((item) => ({ label: item.label, href: item.href }))),
  ...REFERENCE_DATA_TABS.map((tab) => ({ ...tab, section: "Reference & Records" })),
  ...GAMIFICATION_TABS.map((tab) => ({ ...tab, section: "Gamification" })),
  ...SITE_CONTENT_TABS.map((tab) => ({ ...tab, section: "Site Content" })),
  ...MAIL_TABS.map((tab) => ({ ...tab, section: "Mail" })),
  ...CAREERS_TABS.map((tab) => ({ ...tab, section: "Jobs" })),
  ...COMMUNITY_TABS.map((tab) => ({ ...tab, section: "Community" })),
  ...BOOKINGS_TABS.map((tab) => ({ ...tab, section: "Bookings" })),
  ...INTEGRATIONS_TABS.map((tab) => ({ ...tab, section: "Integrations" })),
  ...COMMERCE_TABS.map((tab) => ({ ...tab, section: "Commerce" })),
  ...COURSES_TABS.map((tab) => ({ ...tab, section: "All Courses" })),
  ...CLASSROOMS_TABS.map((tab) => ({ ...tab, section: "Classrooms" })),
  ...LEARNING_PATHS_TABS.map((tab) => ({ ...tab, section: "Learning Paths" })),
  ...SYSTEM_TABS.map((tab) => ({ ...tab, section: "System" })),
].filter(
  (entry, index, all) =>
    all.findIndex((e) => e.label === entry.label && e.href === entry.href) === index,
);

function NavLink({
  href,
  label,
  pathname,
  activePrefixes,
}: {
  href: string;
  label: string;
  pathname: string;
  activePrefixes?: string[];
}) {
  const isActive =
    href === "/admin"
      ? pathname === "/admin"
      : (activePrefixes ?? [href]).some((prefix) => pathname.startsWith(prefix));
  return (
    <Link
      href={href}
      className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
        isActive ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-background"
      }`}
    >
      {label}
    </Link>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return SEARCH_INDEX.filter(
      (entry) => entry.label.toLowerCase().includes(q) || entry.section?.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <nav className="flex w-56 shrink-0 flex-col gap-3 overflow-y-auto border-r border-border bg-surface p-4">
      <div className="relative">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search admin..."
          className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm placeholder:text-muted"
        />
      </div>

      {results ? (
        <div className="flex flex-col gap-0.5">
          {results.length === 0 ? (
            <p className="px-2.5 py-1.5 text-sm text-muted">No matches for &ldquo;{query}&rdquo;.</p>
          ) : (
            results.map((entry) => (
              <Link
                key={`${entry.section ?? ""}-${entry.href}-${entry.label}`}
                href={entry.href}
                className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-background"
              >
                <span>{entry.label}</span>
                {entry.section && <span className="text-xs text-muted">{entry.section}</span>}
              </Link>
            ))
          )}
        </div>
      ) : (
        NAV_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            {!("hideHeader" in group && group.hideHeader) && (
              <span className="mb-0.5 px-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
                {group.label}
              </span>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                pathname={pathname}
                activePrefixes={"activePrefixes" in item ? item.activePrefixes : undefined}
              />
            ))}
          </div>
        ))
      )}
    </nav>
  );
}
