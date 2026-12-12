"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function AdminPageTabs({ tabs }: { tabs: { label: string; href: string }[] }) {
  const pathname = usePathname();
  const activeHref = tabs
    .filter((tab) => pathname.startsWith(tab.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const stripRef = useRef<HTMLDivElement>(null);

  // On a narrow screen the active tab can sit past the strip's right edge.
  // Scroll the strip itself (never the page) so the current tab is in view.
  useEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!strip || !active) return;
    const stripBox = strip.getBoundingClientRect();
    const tabBox = active.getBoundingClientRect();
    const left = tabBox.left - stripBox.left + strip.scrollLeft;
    const right = left + tabBox.width;
    if (left < strip.scrollLeft) strip.scrollLeft = Math.max(0, left - 16);
    else if (right > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = right - strip.clientWidth + 16;
  }, [activeHref]);

  return (
    // At phone width the row scrolls inside its own box (never the page):
    // min-w-0 lets it shrink inside flex/grid parents, tabs don't wrap. The
    // divider is an inset shadow rather than border-b + -mb-px on the tabs,
    // which would overflow the scroll box by 1px and add a vertical scrollbar.
    <div ref={stripRef} className="flex min-w-0 max-w-full gap-6 overflow-x-auto overscroll-x-contain shadow-[inset_0_-1px_0_var(--border-color)] [scrollbar-width:thin]">
      {tabs.map((tab) => {
        const isActive = tab.href === activeHref;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium transition-colors ${
              isActive
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}

// Tab sets: each one only groups pages of the same sidebar area (see
// admin-nav.ts). Settings pages share tabs inside their Settings-hub card.

/** Learning → Certificates & Records. */
export const REFERENCE_DATA_TABS = [
  { label: "Certificates", href: "/admin/certificates" },
  { label: "Quiz attempts", href: "/admin/quiz-attempts" },
  { label: "Tools, certs & companies", href: "/admin/tools" },
  { label: "Categories", href: "/admin/categories" },
];

/** Learning → Gamification. */
export const GAMIFICATION_TABS = [
  { label: "Milestones", href: "/admin/milestones" },
  { label: "Achievements", href: "/admin/achievements" },
  { label: "Leaderboard", href: "/admin/leaderboard" },
];

/** Settings → Website & SEO. */
export const SITE_CONTENT_TABS = [
  { label: "Homepage", href: "/admin/homepage" },
  { label: "Site menu", href: "/admin/site-menu" },
  { label: "Footer", href: "/admin/site-footer" },
  { label: "SEO & marketing", href: "/admin/seo" },
];

/** Settings → Email & notifications. */
export const MAIL_TABS = [
  { label: "Email sending", href: "/admin/mail/smtp" },
  { label: "Email triggers", href: "/admin/mail/triggers" },
  { label: "Send logs", href: "/admin/mail/logs" },
  { label: "Push notifications", href: "/admin/notifications" },
];

/** Careers → Jobs and Job Feed & Approvals. */
export const CAREERS_TABS = [
  { label: "Jobs", href: "/admin/jobs" },
  { label: "Job feed", href: "/admin/job-feed" },
  { label: "Companies", href: "/admin/job-feed/companies" },
  { label: "Feed settings", href: "/admin/job-feed/settings" },
  { label: "Candidates", href: "/admin/candidates" },
];

/** Learners → Community. */
export const COMMUNITY_TABS = [
  { label: "Reports", href: "/admin/community" },
  { label: "All posts", href: "/admin/community/posts" },
];

/** Live training → Enquiries & Leads (hidden while live training is off). */
export const BOOKINGS_TABS = [
  { label: "Lead forms", href: "/admin/lead-forms" },
  { label: "Submissions", href: "/admin/lead-forms/submissions" },
  { label: "Office hours", href: "/admin/office-hours" },
  { label: "Advisor slots", href: "/admin/advisor/slots" },
  { label: "Advisor enquiries", href: "/admin/advisor/enquiries" },
];

/** Settings → Integrations. */
export const INTEGRATIONS_TABS = [
  { label: "Google Contacts", href: "/admin/google-contacts" },
  { label: "Google Calendar", href: "/admin/google-calendar" },
  { label: "Google Reviews", href: "/admin/google-reviews" },
  { label: "Gmail", href: "/admin/gmail" },
];

/** Learning → Courses. "Courses per page" lives in the Settings hub. */
export const COURSES_TABS = [
  { label: "All courses", href: "/admin/courses" },
  { label: "Content library", href: "/instructor/content" },
  { label: "AI course studio", href: "/admin/course-studio" },
];

/** Learning → Courses → AI course studio. Its settings also sit in the Settings hub. */
export const COURSE_STUDIO_TABS = [
  { label: "Studio", href: "/admin/course-studio" },
  { label: "Studio settings", href: "/admin/course-studio/settings" },
];

/** Live training → Classrooms & Events (hidden while live training is off). */
export const CLASSROOMS_TABS = [
  { label: "Classrooms", href: "/admin/classrooms" },
  { label: "Events", href: "/admin/events" },
];

/** Learning → Ratings & Reviews. */
export const RATINGS_TABS = [
  { label: "Lesson ratings", href: "/admin/ratings" },
  { label: "Course reviews", href: "/admin/ratings/courses" },
];

/** Learning → Paths & Certifications. */
export const LEARNING_PATHS_TABS = [
  { label: "Learning paths", href: "/admin/learning-paths" },
  { label: "Certifications", href: "/admin/certifications" },
];

/** Settings → System. */
export const SYSTEM_TABS = [
  { label: "Backups", href: "/admin/backups" },
  { label: "Error log", href: "/admin/errors" },
];
