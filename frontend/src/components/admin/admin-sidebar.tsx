"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  activeBadgeKeys,
  isNavItemActive,
  navBadgeText,
  visibleNavGroups,
  type AdminNavItem,
} from "@/components/admin/admin-nav";
import type { AdminNavBadges } from "@/lib/types";

const BADGE_LABELS: Record<keyof AdminNavBadges, (value: number | boolean) => string> = {
  community_reports: (n) => `${n} reported posts to review`,
  course_reviews_pending: (n) => `${n} course reviews to approve`,
  advisor_enquiries: (n) => `${n} pending enquiries`,
  lead_submissions_7d: (n) => `${n} new submissions`,
  errors_24h: (n) => `${n} errors in the last 24 hours`,
  backup_failed: () => "last backup failed",
};

/** Screen-reader wording for everything an item's badge stands for. */
function badgeDescription(item: AdminNavItem, badges: AdminNavBadges | null): string {
  if (!badges) return "";
  return activeBadgeKeys(item, badges)
    .map((key) => BADGE_LABELS[key](badges[key]))
    .join(", ");
}

function NavLink({
  item,
  pathname,
  badges,
}: {
  item: AdminNavItem;
  pathname: string;
  badges: AdminNavBadges | null;
}) {
  const isActive = isNavItemActive(item, pathname);
  const badge = navBadgeText(item, badges);
  return (
    <Link
      href={badge && item.badgeHref ? item.badgeHref : item.href}
      aria-current={isActive ? "page" : undefined}
      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
        isActive
          ? "bg-accent/15 font-semibold text-foreground shadow-[inset_3px_0_0_var(--accent)]"
          : "text-foreground/80 hover:bg-background hover:text-foreground"
      }`}
    >
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {badge && (
        <span className="shrink-0 rounded-full bg-accent px-1.5 py-px text-[11px] font-bold leading-4 text-accent-foreground">
          <span aria-hidden="true">{badge}</span>
          <span className="sr-only">, {badgeDescription(item, badges)}</span>
        </span>
      )}
    </Link>
  );
}

export function AdminSidebar({
  badges = null,
  liveTraining = true,
}: {
  badges?: AdminNavBadges | null;
  /** Live classes/classrooms/advisors are hidden from the menu while not sold. */
  liveTraining?: boolean;
}) {
  const pathname = usePathname();
  const groups = visibleNavGroups(liveTraining);

  return (
    <nav aria-label="Admin" className="flex w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface p-3">
      {groups.map((group, index) => (
        <div key={group.label} className="flex flex-col gap-px">
          <h2
            className={`px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted ${
              index === 0 ? "pt-1" : "pt-4"
            }`}
          >
            {group.label}
          </h2>
          {group.items.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} badges={badges} />
          ))}
        </div>
      ))}
    </nav>
  );
}
