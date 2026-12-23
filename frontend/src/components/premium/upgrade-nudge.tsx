import Link from "next/link";

import { SparkleIcon } from "@/components/ui/icons";

/**
 * The one upgrade prompt used across the site (Phase 2, BLUEPRINT §2), so
 * every prompt looks and reads the same. Render it only when
 * `shouldUpsell(await getPremiumStatus())` is true; at most one per page.
 *
 * `from` is appended to the /premium link (`?from=lesson-ai`) so we can tell
 * later which prompts bring people in.
 */
export function UpgradeNudge({
  title,
  text,
  perks,
  price,
  cta = "Get Premium",
  from,
  variant = "card",
  headingLevel = "h2",
}: {
  title: string;
  text?: string;
  /** Up to 3 short perk lines shown as a checklist. */
  perks?: string[];
  /** e.g. "₹499/month" (premiumPrice) */
  price?: string;
  cta?: string;
  from: string;
  /** card: boxed block; inline: one line for tight spots. */
  variant?: "card" | "inline";
  /** Use "h3" when the nudge sits inside a section that has its own h2. */
  headingLevel?: "h2" | "h3";
}) {
  const Heading = headingLevel;
  const href = `/premium?from=${encodeURIComponent(from)}`;

  if (variant === "inline") {
    return (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <SparkleIcon className="h-4 w-4 text-accent" />
        <span className="font-medium text-foreground">{title}</span>
        <Link href={href} className="font-semibold text-accent hover:text-accent-hover">
          {cta} →
        </Link>
      </p>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-accent/40 bg-gradient-to-br from-accent/15 via-surface to-surface p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
            <SparkleIcon className="h-4 w-4" /> Premium
          </p>
          <Heading className="text-lg font-semibold leading-snug text-foreground">{title}</Heading>
          {text && <p className="text-sm text-muted">{text}</p>}
          {perks && perks.length > 0 && (
            <ul className="flex flex-col gap-1 text-sm text-foreground">
              {perks.slice(0, 3).map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <span aria-hidden className="mt-0.5 text-accent">✓</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
          <Link
            href={href}
            className="inline-flex min-h-11 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            {cta}
          </Link>
          {price && <span className="text-xs text-muted">{price}</span>}
        </div>
      </div>
    </section>
  );
}
