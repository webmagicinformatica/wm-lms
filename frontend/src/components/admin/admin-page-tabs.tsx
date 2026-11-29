"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminPageTabs({ tabs }: { tabs: { label: string; href: string }[] }) {
  const pathname = usePathname();
  const activeHref = tabs
    .filter((tab) => pathname.startsWith(tab.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    // At phone width the row scrolls inside its own box (never the page):
    // min-w-0 lets it shrink inside flex/grid parents, tabs don't wrap. The
    // divider is an inset shadow rather than border-b + -mb-px on the tabs,
    // which would overflow the scroll box by 1px and add a vertical scrollbar.
    <div className="flex min-w-0 max-w-full gap-6 overflow-x-auto overscroll-x-contain shadow-[inset_0_-1px_0_var(--border-color)] [scrollbar-width:thin]">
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

export const REFERENCE_DATA_TABS = [
  { label: "Certificates", href: "/admin/certificates" },
  { label: "Quiz Attempts", href: "/admin/quiz-attempts" },
  { label: "Tools, Certs & Companies", href: "/admin/tools" },
  { label: "Categories", href: "/admin/categories" },
];

export const GAMIFICATION_TABS = [
  { label: "Milestones", href: "/admin/milestones" },
  { label: "Achievements", href: "/admin/achievements" },
  { label: "Leaderboard", href: "/admin/leaderboard" },
];

export const SITE_CONTENT_TABS = [
  { label: "Homepage", href: "/admin/homepage" },
  { label: "Site Menu", href: "/admin/site-menu" },
  { label: "Site Footer", href: "/admin/site-footer" },
  { label: "SEO & Marketing", href: "/admin/seo" },
];

export const MAIL_TABS = [
  { label: "SMTP Settings", href: "/admin/mail/smtp" },
  { label: "Email Triggers", href: "/admin/mail/triggers" },
  { label: "Send Logs", href: "/admin/mail/logs" },
];

export const CAREERS_TABS = [
  { label: "Jobs", href: "/admin/jobs" },
  { label: "Job feed", href: "/admin/job-feed" },
  { label: "Companies", href: "/admin/job-feed/companies" },
  { label: "Feed settings", href: "/admin/job-feed/settings" },
  { label: "Candidates", href: "/admin/candidates" },
];

export const COMMUNITY_TABS = [
  { label: "Reports", href: "/admin/community" },
  { label: "All Posts", href: "/admin/community/posts" },
];

export const BOOKINGS_TABS = [
  { label: "Lead Forms", href: "/admin/lead-forms" },
  { label: "Submissions", href: "/admin/lead-forms/submissions" },
  { label: "Office Hours", href: "/admin/office-hours" },
  { label: "Advisor Slots", href: "/admin/advisor/slots" },
  { label: "Advisor Enquiries", href: "/admin/advisor/enquiries" },
];


export const INTEGRATIONS_TABS = [
  { label: "Google Contacts", href: "/admin/google-contacts" },
  { label: "Google Calendar", href: "/admin/google-calendar" },
  { label: "Google Reviews", href: "/admin/google-reviews" },
  { label: "Gmail", href: "/admin/gmail" },
];

export const COMMERCE_TABS = [
  { label: "Enrollments", href: "/admin/enrollments" },
  { label: "Orders & Revenue", href: "/admin/orders" },
  { label: "Premium & Subscriptions", href: "/admin/subscriptions" },
];

export const COURSES_TABS = [
  { label: "All Courses", href: "/admin/courses" },
  { label: "Content Library", href: "/instructor/content" },
  { label: "Catalog Settings", href: "/admin/courses/settings" },
];

export const CLASSROOMS_TABS = [
  { label: "Classrooms", href: "/admin/classrooms" },
  { label: "Events", href: "/admin/events" },
];

export const LEARNING_PATHS_TABS = [
  { label: "Learning Paths", href: "/admin/learning-paths" },
  { label: "Certifications", href: "/admin/certifications" },
];

export const SYSTEM_TABS = [
  { label: "Backups", href: "/admin/backups" },
  { label: "Error Log", href: "/admin/errors" },
];
