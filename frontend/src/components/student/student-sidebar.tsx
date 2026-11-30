"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";

import {
  ChatIcon,
  CheckCircleIcon,
  BookOpenIcon,
  ShieldCheckIcon,
  RouteIcon,
  BriefcaseIcon,
  CalendarIcon,
  CompassIcon,
  ExternalLinkIcon,
  HomeIcon,
  NewspaperIcon,
  SparkleIcon,
} from "@/components/ui/icons";

type IconComponent = (props: { className?: string }) => React.ReactElement;

type NavItem = {
  label: string;
  href: string;
  icon: IconComponent;
  /** Shown as a small trailing count when known (omitted, not 0, when unknown). */
  count?: number;
  /** Only active on this exact path (the dashboard home, which every other
   * /student/* route would otherwise also match). */
  exact?: boolean;
  /** Other paths that belong to this item (a hub with tabs). */
  activePrefixes?: string[];
};

export type StudentSidebarUser = {
  name: string;
  avatarUrl: string | null;
  /** e.g. "Premium plan" -- null when the student has no active plan. */
  planLabel: string | null;
  /** e.g. "renews 12 Dec" / "ends 12 Dec" -- null when unknown. */
  planDetail: string | null;
  /** Premium is on for the site and this learner lacks it (never true for
   *  admins). Computed from the Premium status, like the header pill. */
  freePlan?: boolean;
};

export type StudentSidebarCounts = {
  courses?: number;
  bookmarks?: number;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

// Same tab for every link. Routes outside /student leave the dashboard shell
// for the main site, so they get a trailing icon to say so.
function leavesDashboard(href: string) {
  return href !== "/student" && !href.startsWith("/student/");
}

function isActive(pathname: string, href: string, exact = false) {
  return pathname === href || (!exact && pathname.startsWith(`${href}/`));
}

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const { href, label, icon: Icon, count, exact, activePrefixes = [] } = item;
  const active = isActive(pathname, href, exact) || activePrefixes.some((p) => isActive(pathname, p));
  const external = leavesDashboard(href);
  // Spelled out for screen readers; visually it's a bare count and an icon.
  const accessibleName = [
    label,
    count !== undefined ? `, ${count}` : "",
    external ? " (leaves the dashboard)" : "",
  ].join("");
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      aria-label={accessibleName === label ? undefined : accessibleName}
      className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${
        active ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-background"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1">{label}</span>
      {count !== undefined && (
        <span className={`text-xs tabular-nums ${active ? "text-accent-foreground" : "text-muted"}`}>{count}</span>
      )}
      {external && <ExternalLinkIcon className={`h-3.5 w-3.5 shrink-0 ${active ? "" : "text-muted"}`} />}
    </Link>
  );
}

export function StudentSidebar({
  user,
  counts = {},
  liveTraining = true,
  premium = false,
  isPremiumMember = false,
}: {
  user?: StudentSidebarUser | null;
  counts?: StudentSidebarCounts;
  liveTraining?: boolean;
  premium?: boolean;
  /** Has Premium (or is an admin): the "Premium" sales link is hidden. */
  isPremiumMember?: boolean;
}) {
  const pathname = usePathname();
  // ResponsiveSidebar mounts this nav twice (desktop column + phone menu),
  // so group-label ids must be unique per instance.
  const idPrefix = useId();
  // Free plan: say so, and offer the upgrade as a quiet text link under the
  // card (never nested in it). Hidden on the dashboard, whose banner is that
  // page's one upgrade prompt.
  const freePlan = Boolean(premium && user?.freePlan);
  const showUpgradeLink = freePlan && pathname !== "/student";

  // Kept short on purpose: related pages live behind one entry and switch
  // with tabs on the page (components/student/hub-tabs.tsx).
  const groups: { label: string; items: NavItem[] }[] = [
    {
      label: "Learn",
      items: [
        {
          label: "My Learning",
          href: "/student/my-courses",
          icon: BookOpenIcon,
          count: counts.courses,
          // Exact, so "My Tracks" lights up on its own page; bookmarks and
          // certificates are tabs of My Learning.
          exact: true,
          activePrefixes: ["/student/bookmarks", "/student/certificates"],
        },
        { label: "My Tracks", href: "/student/my-courses/tracks", icon: RouteIcon },
        { label: "Mock Tests", href: "/mock-tests", icon: ShieldCheckIcon },
        ...(liveTraining ? [{ label: "Live Sessions", href: "/events", icon: CalendarIcon }] : []),
      ],
    },
    {
      label: "Career",
      items: premium
        ? [
            // Career home (P4-02) is the Career landing page; free learners see its locked preview.
            { label: "Career home", href: "/student/career/home", icon: CompassIcon },
            // Exact, so it doesn't light up on Career home (/student/career/home).
            { label: "Jobs for you", href: "/student/career", icon: BriefcaseIcon, exact: true },
            { label: "CV Builder", href: "/student/cv", icon: NewspaperIcon },
            { label: "Applications", href: "/student/applications", icon: CheckCircleIcon },
            { label: "Mock Interviews", href: "/student/interviews", icon: ChatIcon },
            ...(isPremiumMember ? [] : [{ label: "Premium", href: "/premium?from=sidebar-nav", icon: SparkleIcon, activePrefixes: ["/premium"] }]),
          ]
        : [{ label: "Job Opportunities", href: "/jobs", icon: BriefcaseIcon }],
    },
    {
      label: "Community",
      items: [
        { label: "Community", href: "/community", icon: ChatIcon },
        { label: "Saved Articles", href: "/student/saved-posts", icon: NewspaperIcon },
      ],
    },
  ];

  return (
    <nav
      aria-label="Student dashboard"
      className="flex w-64 shrink-0 flex-col gap-1 overflow-y-auto border-r border-border bg-surface p-3"
    >
      {user && (
        <Link
          href="/student/profile"
          className={`${showUpgradeLink ? "mb-1" : "mb-2"} flex items-center gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground`}
        >
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 rounded-full border border-border object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground"
            >
              {initials(user.name)}
            </span>
          )}
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-foreground">{user.name}</span>
            <span className="truncate text-xs text-muted">
              {freePlan ? (
                "Free plan"
              ) : user.planLabel ? (
                <>
                  <span className="font-medium text-foreground">{user.planLabel}</span>
                  {user.planDetail && <> &middot; {user.planDetail}</>}
                </>
              ) : (
                "View profile"
              )}
            </span>
          </span>
        </Link>
      )}
      {showUpgradeLink && (
        <Link
          href="/premium?from=sidebar"
          className="mb-2 flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          <SparkleIcon className="h-3.5 w-3.5 text-accent" />
          Upgrade to Premium
        </Link>
      )}

      {/* Rewards (milestones, achievements, leaderboard) and Refer Friends live
          on the dashboard itself, so "Dashboard" stays active on those pages. */}
      <NavLink
        item={{
          label: "Dashboard",
          href: "/student",
          icon: HomeIcon,
          exact: true,
          activePrefixes: ["/student/milestones", "/student/achievements", "/student/leaderboard", "/student/referrals"],
        }}
        pathname={pathname}
      />

      {groups.map((group) => (
        <div
          key={group.label}
          role="group"
          aria-labelledby={`${idPrefix}-${group.label}`}
          className="flex flex-col gap-0.5"
        >
          <span
            id={`${idPrefix}-${group.label}`}
            className="mt-3 mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted"
          >
            {group.label}
          </span>
          {group.items.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
        </div>
      ))}
    </nav>
  );
}
