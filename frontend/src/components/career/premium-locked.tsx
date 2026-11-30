import Link from "next/link";

/** Shown to learners without Premium on a Premium-only page. */
export function PremiumLocked({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-accent/40 bg-accent/5 p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{text}</p>
      <Link
        href="/premium?from=career-locked"
        className="mt-4 inline-flex rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
      >
        See Premium
      </Link>
    </div>
  );
}
