"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";

import {
  BookmarkIcon,
  ChatIcon,
  CheckCircleIcon,
  BookOpenIcon,
  BriefcaseIcon,
  CalendarIcon,
  DownloadIcon,
  ExternalLinkIcon,
  HomeIcon,
  LayersIcon,
  NewspaperIcon,
  RouteIcon,
  ShieldCheckIcon,
  SparkleIcon,
  StarIcon,
  TrophyIcon,
  UserIcon,
  UsersIcon,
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
};

export type StudentSidebarUser = {
  name: string;
  avatarUrl: string | null;
  /** e.g. "Premium plan" -- null when the student has no active plan. */
  planLabel: string | null;
  /** e.g. "renews 12 Dec" / "ends 12 Dec" -- null when unknown. */
  planDetail: string | null;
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
  const { href, label, icon: Icon, count, exact } = item;
  const active = isActive(pathname, href, exact);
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
}: {
  user?: StudentSidebarUser | null;
  counts?: StudentSidebarCounts;
  liveTraining?: boolean;
  premium?: boolean;
}) {
  const pathname = usePathname();
  // ResponsiveSidebar mounts this nav twice (desktop column + phone menu),
  // so group-label ids must be unique per instance.
  const idPrefix = useId();

  const groups: { label: string; items: NavItem[] }[] = [
    {
      label: "Learn",
      items: [
        { label: "My Courses", href: "/student/my-courses", icon: BookOpenIcon, count: counts.courses },
        { label: "Bookmarks", href: "/student/bookmarks", icon: BookmarkIcon, count: counts.bookmarks },
        ...(liveTraining ? [{ label: "Live Sessions", href: "/events", icon: CalendarIcon }] : []),
        { label: "Browse Courses", href: "/courses", icon: LayersIcon },
        { label: "Learning Paths", href: "/learning-paths", icon: RouteIcon },
        { label: "Career Tracks", href: "/career-tracks", icon: BriefcaseIcon },
        { label: "Certification Tracks", href: "/certifications", icon: ShieldCheckIcon },
      ],
    },
    {
      label: "Progress",
      items: [
        { label: "My Certificates", href: "/student/certificates", icon: DownloadIcon },
        { label: "Refer Friends", href: "/student/referrals", icon: UsersIcon },
        ...(premium
          ? [
              { label: "Career & Jobs", href: "/student/career", icon: BriefcaseIcon },
              { label: "CV Builder", href: "/student/cv", icon: NewspaperIcon },
              { label: "Applications", href: "/student/applications", icon: CheckCircleIcon },
              { label: "Mock Interviews", href: "/student/interviews", icon: ChatIcon },
              { label: "Premium", href: "/premium", icon: SparkleIcon },
            ]
          : []),
        { label: "Milestones", href: "/student/milestones", icon: TrophyIcon },
        { label: "Achievements", href: "/student/achievements", icon: SparkleIcon },
        { label: "Leaderboard", href: "/student/leaderboard", icon: StarIcon },
      ],
    },
    {
      label: "Community",
      items: [
        { label: "Community", href: "/community", icon: UsersIcon },
        { label: "Job Opportunities", href: "/jobs", icon: BriefcaseIcon },
        { label: "Saved Articles", href: "/student/saved-posts", icon: NewspaperIcon },
        { label: "My Profile", href: "/student/profile", icon: UserIcon },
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
          className="mb-2 flex items-center gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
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
              {user.planLabel ? (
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

      <NavLink item={{ label: "Dashboard", href: "/student", icon: HomeIcon, exact: true }} pathname={pathname} />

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
