import Link from "next/link";
import { ReactNode } from "react";

import { Tool } from "@/lib/types";
import { ToolIconRow } from "@/components/ui/tool-icon-row";

/** Shared gradient tile used by the homepage's "Explore" sections (Classrooms,
 * Courses, Learning Tracks) -- a big translucent corner icon, an uppercase
 * badge, title/description, a meta line, and a footer CTA + tool icons. */
export function ExploreTile({
  href,
  icon,
  badge,
  title,
  description,
  meta,
  ctaLabel,
  tools,
}: {
  href: string;
  icon: ReactNode;
  badge: string;
  title: string;
  description?: string | null;
  meta?: string;
  ctaLabel: string;
  tools?: Tool[];
}) {
  return (
    <Link
      href={href}
      className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-accent/10 via-surface to-surface p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
    >
      <span className="pointer-events-none absolute -right-6 -top-6 flex h-28 w-28 items-center justify-center rounded-full bg-accent/10 text-accent/50 transition-transform group-hover:scale-110">
        {icon}
      </span>
      <span className="relative w-fit rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-accent">
        {badge}
      </span>
      <div className="relative flex flex-col gap-1.5">
        <h3 className="text-xl font-bold leading-snug text-foreground group-hover:text-accent">
          {title}
        </h3>
        {/* div, not p: descriptions are rich text with their own <p>s, and a
            nested <p> makes the browser rewrite the markup (hydration error). */}
        {description && (
          <div
            className="prose prose-sm line-clamp-2 max-w-none text-sm text-muted"
            dangerouslySetInnerHTML={{ __html: description }}
          />
        )}
        {meta && (
          <span className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted">{meta}</span>
        )}
      </div>
      <div className="relative mt-auto flex items-end justify-between gap-3">
        <span className="text-sm font-medium text-accent">
          {ctaLabel} &rarr;
        </span>
        {tools && tools.length > 0 && <ToolIconRow tools={tools} />}
      </div>
    </Link>
  );
}
