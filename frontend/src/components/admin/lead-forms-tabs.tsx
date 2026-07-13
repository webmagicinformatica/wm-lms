import Link from "next/link";

const TABS = [
  { key: "forms", label: "Lead Forms", href: "/admin/lead-forms" },
  { key: "submissions", label: "Submissions", href: "/admin/lead-forms/submissions" },
] as const;

export function LeadFormsTabs({ active }: { active: (typeof TABS)[number]["key"] }) {
  return (
    <div className="flex gap-1 border-b border-border">
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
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
