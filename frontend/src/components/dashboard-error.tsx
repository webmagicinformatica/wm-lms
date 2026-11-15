"use client";

import Link from "next/link";

/**
 * Error boundary body for the admin/student areas. Rendered by a segment's
 * error.tsx, which sits inside that segment's layout -- so the DashboardShell
 * sidebar stays put and the user can retry or navigate elsewhere.
 */
export function DashboardError({
  error,
  retry,
  homeHref,
  homeLabel,
}: {
  error: Error & { digest?: string };
  retry: () => void;
  homeHref: string;
  homeLabel: string;
}) {
  return (
    <main
      role="alert"
      className="flex flex-1 flex-col items-center justify-center gap-4 p-4 py-24 text-center sm:p-6 lg:p-8"
    >
      <span className="text-sm font-semibold text-red-600">Error</span>
      <h1 className="text-2xl font-bold text-foreground">This page couldn&apos;t load</h1>
      <p className="max-w-sm text-sm text-muted">
        Something went wrong while loading this page. Try again, or pick another page from the menu.
      </p>
      {error.digest && <p className="text-xs text-muted">Reference: {error.digest}</p>}
      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          Try again
        </button>
        <Link
          href={homeHref}
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface"
        >
          {homeLabel}
        </Link>
      </div>
    </main>
  );
}
