import Link from "next/link";

import { getSiteFeatures } from "@/lib/site-features";

const TABS = [
  { label: "Courses", href: "/courses" },
  { label: "Classrooms", href: "/classrooms" },
  { label: "Learning Paths", href: "/learning-paths" },
  { label: "Certifications", href: "/certifications" },
] as const;

export async function CatalogTabs({
  active,
}: {
  active: "courses" | "classrooms" | "learning-paths" | "certifications";
}) {
  // Classrooms are live cohort programs, hidden while live training is off.
  const { live_training_enabled } = await getSiteFeatures();
  const tabs = live_training_enabled ? TABS : TABS.filter((tab) => tab.href !== "/classrooms");
  return (
    // Scrolls sideways within its own strip on narrow phones instead of
    // widening the page.
    <div className="flex gap-6 overflow-x-auto border-b border-border [scrollbar-width:none]">
      {tabs.map((tab) => {
        const isActive = tab.href === `/${active}`;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium transition-colors ${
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
