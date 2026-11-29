import Link from "next/link";

import { Category, Tool } from "@/lib/types";
import { CourseBanner } from "@/components/course-banner";
import { CategoryBadge } from "@/components/ui/category-badge";
import { ToolIconRow } from "@/components/ui/tool-icon-row";
import { ChevronRightIcon, LayersIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";

/** Same visual language as CourseCard, generalized for the three curated
 * collection types (learning path, classroom, certification) that don't
 * have an instructor/rating/duration -- just a course count, and
 * optionally a price (classrooms) or a kind badge (learning paths). */
export function CollectionCard({
  href,
  title,
  description,
  thumbnailUrl,
  category,
  tools,
  certs,
  courseCount,
  cornerBadge,
  price,
  ctaLabel,
}: {
  href: string;
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  category: Category | null;
  tools: Tool[];
  certs: Tool[];
  courseCount: number;
  cornerBadge?: string;
  price?: { currency: string; price: string };
  ctaLabel: string;
}) {
  const isFree = price !== undefined && Number(price.price) === 0;

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-all hover:-translate-y-1 hover:border-accent/60 hover:shadow-xl"
    >
      <div className="relative h-44 w-full shrink-0 overflow-hidden">
        <CourseBanner thumbnailUrl={thumbnailUrl} alt={title} seed={title} className="absolute inset-0 h-full w-full" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

        <div className="relative flex h-full flex-col justify-between p-4">
          <div className="flex items-start justify-between gap-2">
            {cornerBadge ? (
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground shadow-sm">
                {cornerBadge}
              </span>
            ) : (
              <span />
            )}
            {price && (
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-900 shadow-sm">
                {isFree ? "Free" : formatMoney(price.price, price.currency)}
              </span>
            )}
          </div>

          <h2 className="line-clamp-2 text-lg font-extrabold leading-snug text-white drop-shadow-sm">
            {title}
          </h2>
        </div>
      </div>

      <div className="flex flex-col gap-3 p-5">
        <CategoryBadge category={category} />

        {description && (
          <div
            className="prose prose-sm line-clamp-2 max-w-none text-sm text-muted"
            dangerouslySetInnerHTML={{ __html: description }}
          />
        )}

        <ToolIconRow tools={[...tools, ...certs]} />

        <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
          <span className="flex w-fit items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-xs font-medium text-muted">
            <LayersIcon className="h-3.5 w-3.5" />
            {courseCount > 0 ? `${courseCount} ${courseCount === 1 ? "course" : "courses"}` : "Mock tests available"}
          </span>

          <span className="flex shrink-0 items-center gap-1 rounded-full bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground transition-colors group-hover:bg-accent-hover">
            {ctaLabel}
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
