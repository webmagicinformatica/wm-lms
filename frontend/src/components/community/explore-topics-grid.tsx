import { PopularTag } from "@/lib/types";
import { ExploreTile } from "@/components/explore-tile";
import { ChatIcon } from "@/components/ui/icons";

export function ExploreTopicsGrid({ tags }: { tags: PopularTag[] }) {
  if (tags.length === 0) return null;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold tracking-tight text-foreground">Explore by Topic</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tags.map((tag) => (
          <ExploreTile
            key={tag.id}
            href={`/community?sort=recent&q=${encodeURIComponent(tag.name)}`}
            icon={<ChatIcon className="h-12 w-12" />}
            badge="Topic"
            title={tag.name}
            meta={`${tag.count} discussion${tag.count === 1 ? "" : "s"}`}
            ctaLabel="Browse"
          />
        ))}
      </div>
    </section>
  );
}
