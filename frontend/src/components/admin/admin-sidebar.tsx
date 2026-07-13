"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/admin" },
      { label: "Analytics", href: "/admin/analytics" },
      { label: "Users", href: "/admin/users" },
      { label: "Community Reports", href: "/admin/community" },
      { label: "Community: All Posts", href: "/admin/community/posts" },
    ],
  },
  {
    label: "Catalog",
    items: [
      { label: "All Courses", href: "/admin/courses" },
      { label: "Content Library", href: "/instructor/content" },
      { label: "Classrooms", href: "/admin/classrooms" },
      { label: "Events", href: "/admin/events" },
      { label: "Learning Paths", href: "/admin/learning-paths" },
      { label: "Certifications", href: "/admin/certifications" },
      { label: "Categories", href: "/admin/categories" },
      { label: "Tools, Certs & Companies", href: "/admin/tools" },
      { label: "Blog", href: "/admin/blog" },
      { label: "Newsletter Subscribers", href: "/admin/newsletter" },
      { label: "Quiz Attempts", href: "/admin/quiz-attempts" },
    ],
  },
  {
    label: "Lead Capture",
    items: [{ label: "Lead Forms", href: "/admin/lead-forms" }],
  },
  {
    label: "Commerce",
    items: [
      { label: "Enrollments", href: "/admin/enrollments" },
      { label: "Certificates", href: "/admin/certificates" },
      { label: "Orders & Revenue", href: "/admin/orders" },
      { label: "Subscriptions", href: "/admin/subscriptions" },
      { label: "Subscription Plans", href: "/admin/subscription-plans" },
    ],
  },
  {
    label: "Careers",
    items: [
      { label: "Job Opportunities", href: "/admin/jobs" },
      { label: "Candidates", href: "/admin/candidates" },
    ],
  },
  {
    label: "Gamification",
    items: [
      { label: "Milestones", href: "/admin/milestones" },
      { label: "Achievements", href: "/admin/achievements" },
      { label: "Leaderboard", href: "/admin/leaderboard" },
    ],
  },
  {
    label: "Integrations",
    items: [{ label: "Google Contacts", href: "/admin/google-contacts" }],
  },
  {
    label: "Site Content",
    items: [
      { label: "Site Menu", href: "/admin/site-menu" },
      { label: "Site Footer", href: "/admin/site-footer" },
    ],
  },
  {
    label: "System",
    items: [{ label: "Database Backups", href: "/admin/backups" }],
  },
];

const MAIL_NAV_ITEMS = [
  { label: "SMTP Settings", href: "/admin/mail/smtp" },
  { label: "Email Triggers", href: "/admin/mail/triggers" },
  { label: "Send Logs", href: "/admin/mail/logs" },
];

function NavLink({ href, label, pathname }: { href: string; label: string; pathname: string }) {
  const isActive = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        isActive ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-background"
      }`}
    >
      {label}
    </Link>
  );
}

function MailNavGroup({ pathname }: { pathname: string }) {
  const isWithinMail = pathname.startsWith("/admin/mail");
  const [isOpen, setIsOpen] = useState(isWithinMail);

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className="mb-1 flex items-center justify-between px-2 text-xs font-semibold uppercase tracking-wide text-muted"
      >
        Mail
        <span className={`transition-transform ${isOpen ? "rotate-90" : ""}`}>&rsaquo;</span>
      </button>
      {isOpen &&
        MAIL_NAV_ITEMS.map((item) => (
          <NavLink key={item.href} href={item.href} label={item.label} pathname={pathname} />
        ))}
    </div>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <nav className="flex w-56 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-surface p-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <span className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-muted">
            {group.label}
          </span>
          {group.items.map((item) => (
            <NavLink key={item.href} href={item.href} label={item.label} pathname={pathname} />
          ))}
        </div>
      ))}
      <MailNavGroup pathname={pathname} />
    </nav>
  );
}
