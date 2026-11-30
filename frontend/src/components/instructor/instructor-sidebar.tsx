"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/instructor" },
  { label: "My Courses", href: "/instructor/courses" },
  { label: "Content Library", href: "/instructor/content" },
  { label: "Office Hours", href: "/instructor/office-hours" },
  { label: "Security", href: "/instructor/security" },
];

export function InstructorSidebar({ showOfficeHours = true }: { showOfficeHours?: boolean }) {
  const pathname = usePathname();
  const items = showOfficeHours
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => item.href !== "/instructor/office-hours");

  return (
    <nav className="flex w-56 shrink-0 flex-col gap-1 overflow-y-auto border-r border-border bg-surface p-4">
      <span className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted">
        Instructor
      </span>
      {items.map((item) => {
        const isActive =
          item.href === "/instructor" ? pathname === "/instructor" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-accent text-accent-foreground"
                : "text-foreground hover:bg-background"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
