"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  BookmarkIcon,
  BookOpenIcon,
  BriefcaseIcon,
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

const NAV_GROUPS = [
  {
    label: "Learn",
    items: [
      { label: "My Courses", href: "/student/my-courses", icon: BookOpenIcon },
      { label: "Browse Courses", href: "/courses", icon: LayersIcon },
      { label: "Learning Paths", href: "/learning-paths", icon: RouteIcon },
      { label: "Career Tracks", href: "/career-tracks", icon: BriefcaseIcon },
      { label: "Certification Tracks", href: "/certifications", icon: ShieldCheckIcon },
      { label: "Bookmarks", href: "/student/bookmarks", icon: BookmarkIcon },
    ],
  },
  {
    label: "Progress",
    items: [
      { label: "My Certificates", href: "/student/certificates", icon: DownloadIcon },
      { label: "Milestones", href: "/student/milestones", icon: TrophyIcon },
      { label: "Achievements", href: "/student/achievements", icon: SparkleIcon },
      { label: "Leaderboard", href: "/student/leaderboard", icon: StarIcon },
    ],
  },
  {
    label: "More",
    items: [
      { label: "Community", href: "/community", icon: UsersIcon },
      { label: "Job Opportunities", href: "/jobs", icon: BriefcaseIcon },
      { label: "Saved Articles", href: "/student/saved-posts", icon: NewspaperIcon },
    ],
  },
];

// Anything outside /student/* takes the student out of the dashboard shell
// entirely (into the main site's browse/community/jobs pages) -- those open
// in a new tab so the dashboard stays put, rather than being navigated away
// from underneath the student.
function leavesDashboard(href: string) {
  return href !== "/student" && !href.startsWith("/student/");
}

function NavLink({
  href,
  label,
  icon: Icon,
  pathname,
}: {
  href: string;
  label: string;
  icon: (props: { className?: string }) => React.ReactElement;
  pathname: string;
}) {
  const isActive = href === "/student" ? pathname === "/student" : pathname.startsWith(href);
  const external = leavesDashboard(href);
  return (
    <Link
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        isActive ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-background"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1">{label}</span>
      {external && <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />}
    </Link>
  );
}

export function StudentSidebar() {
  const pathname = usePathname();

  return (
    <nav className="flex w-60 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-surface p-4">
      <NavLink href="/student" label="Dashboard" icon={HomeIcon} pathname={pathname} />
      <NavLink href="/student/profile" label="My Profile" icon={UserIcon} pathname={pathname} />
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <span className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-muted">
            {group.label}
          </span>
          {group.items.map((item) => (
            <NavLink key={item.href} {...item} pathname={pathname} />
          ))}
        </div>
      ))}
    </nav>
  );
}
