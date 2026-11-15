import Link from "next/link";

import { CheckCircleIcon } from "@/components/ui/icons";

export type StrengthItem = {
  label: string;
  done: boolean;
  /** Where to go to fill it in. */
  href: string;
};

/** "Profile strength" side card: the share of checklist items filled in,
 * with a link to fill each missing one. Computed from real profile data on
 * the server -- see buildStrengthItems in page.tsx. */
export function ProfileStrengthCard({ items }: { items: StrengthItem[] }) {
  const done = items.filter((i) => i.done).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;

  return (
    <section aria-labelledby="profile-strength-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="profile-strength-title" className="text-base font-semibold">
          Profile strength
        </h2>
        <strong className="text-lg font-bold text-foreground">{percent}%</strong>
      </div>
      <div
        role="progressbar"
        aria-labelledby="profile-strength-title"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1.5 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-sm text-muted">
        {percent === 100
          ? "Your profile is complete. Recruiters see your best side."
          : "A complete profile makes it easier for recruiters to pick you."}
      </p>
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2.5 text-sm">
            {item.done ? (
              <CheckCircleIcon className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full border-2 border-border" />
            )}
            <span className={`flex-1 ${item.done ? "text-muted" : "text-foreground"}`}>
              {item.label}
              <span className="sr-only">{item.done ? " (done)" : " (missing)"}</span>
            </span>
            {!item.done && (
              <Link
                href={item.href}
                className="rounded-sm font-semibold text-foreground underline decoration-accent decoration-2 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
              >
                Add<span className="sr-only"> {item.label.toLowerCase()}</span>
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
