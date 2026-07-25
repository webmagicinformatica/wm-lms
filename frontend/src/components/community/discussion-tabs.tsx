import Link from "next/link";

const TABS: { label: string; value: "recent" | "popular" | "unanswered" }[] = [
  { label: "Recent", value: "recent" },
  { label: "Popular", value: "popular" },
  { label: "Unanswered", value: "unanswered" },
];

export function DiscussionTabs({
  activeSort,
  q,
  basePath = "/community",
}: {
  activeSort: "recent" | "popular" | "unanswered";
  q?: string;
  basePath?: string;
}) {
  return (
    <div className="flex w-fit gap-1 rounded-md border border-border bg-surface p-1">
      {TABS.map((tab) => {
        const query = new URLSearchParams({ sort: tab.value });
        if (q) query.set("q", q);
        return (
          <Link
            key={tab.value}
            href={`${basePath}?${query.toString()}`}
            className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              activeSort === tab.value ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
