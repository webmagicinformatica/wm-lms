"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-background px-6 py-24 text-center">
      <span className="text-sm font-semibold text-red-600">Error</span>
      <h1 className="text-2xl font-bold text-foreground">Something went wrong</h1>
      <p className="max-w-sm text-sm text-muted">
        An unexpected error occurred. Try again, or head back to the course catalog.
      </p>
      {error.digest && (
        <p className="text-xs text-muted">Reference: {error.digest}</p>
      )}
      <div className="flex gap-3 pt-2">
        <button
          onClick={() => unstable_retry()}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          Try again
        </button>
        <Link
          href="/courses"
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface"
        >
          Browse courses
        </Link>
      </div>
    </main>
  );
}
