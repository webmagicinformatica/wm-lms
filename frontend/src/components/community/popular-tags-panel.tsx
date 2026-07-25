import Link from "next/link";

import { PopularTag } from "@/lib/types";
import { TagIcon } from "@/components/ui/icons";

export function PopularTagsPanel({ tags }: { tags: PopularTag[] }) {
  if (tags.length === 0) return null;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <TagIcon className="h-5 w-5 text-accent" />
        <h3 className="font-semibold text-foreground">Popular Tags</h3>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <Link
            key={tag.id}
            href={`/community?sort=recent&q=${encodeURIComponent(tag.name)}`}
            className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          >
            {tag.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
