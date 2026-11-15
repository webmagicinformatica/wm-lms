import Link from "next/link";
import { ReactNode } from "react";

/** Shared "nothing here yet" panel for list/grid pages: an icon, a title,
 * a sentence of body copy and an optional call to action (a link). */
export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  /** An icon element; it is decorative, so give it no accessible name. */
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center sm:py-16">
      <span
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-foreground [&>svg]:h-6 [&>svg]:w-6"
      >
        {icon}
      </span>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {children && <div className="max-w-md text-sm text-muted">{children}</div>}
      {action && (
        <Link
          href={action.href}
          className="mt-1 inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
