"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Tab = { label: string; href: string };

/** Tabs for the student hubs: each hub is one sidebar entry, and these switch
 * between its pages (see components/student/student-sidebar.tsx). */
export const LEARNING_TABS: Tab[] = [
  { label: "Courses", href: "/student/my-courses" },
  { label: "Paths & tracks", href: "/student/my-courses/tracks" },
  { label: "Bookmarks", href: "/student/bookmarks" },
  { label: "Certificates", href: "/student/certificates" },
];

export const CAREER_TABS: Tab[] = [
  { label: "Jobs for you", href: "/student/career" },
  { label: "CV Builder", href: "/student/cv" },
  { label: "Applications", href: "/student/applications" },
  { label: "Mock interviews", href: "/student/interviews" },
];

export const REWARDS_TABS: Tab[] = [
  { label: "Dashboard", href: "/student" },
  { label: "Milestones", href: "/student/milestones" },
  { label: "Achievements", href: "/student/achievements" },
  { label: "Leaderboard", href: "/student/leaderboard" },
  { label: "Refer friends", href: "/student/referrals" },
];

export function HubTabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const pathname = usePathname();
  const active = tabs
    .filter((t) => pathname === t.href || pathname.startsWith(`${t.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav
      aria-label={label}
      className="-mx-4 flex min-w-0 gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
    >
      {tabs.map((t) => {
        const on = t.href === active;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${
              on ? "bg-foreground text-background" : "border border-border text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
