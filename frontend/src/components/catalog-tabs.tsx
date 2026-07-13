import Link from "next/link";

const TABS = [
  { label: "Courses", href: "/courses" },
  { label: "Classrooms", href: "/classrooms" },
  { label: "Learning Paths", href: "/learning-paths" },
  { label: "Certifications", href: "/certifications" },
] as const;

export function CatalogTabs({
  active,
}: {
  active: "courses" | "classrooms" | "learning-paths" | "certifications";
}) {
  return (
    <div className="flex gap-6 border-b border-border">
      {TABS.map((tab) => {
        const isActive = tab.href === `/${active}`;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`-mb-px border-b-2 px-1 pb-3 text-sm font-medium transition-colors ${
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
