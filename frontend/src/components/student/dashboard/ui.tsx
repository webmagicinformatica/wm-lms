import Link from "next/link";

import { ChevronRightIcon } from "@/components/ui/icons";
import { clampPercent } from "@/lib/format";

/** Shared look for every card on the student dashboard, so the page reads as
 * one system: same radius, border, surface and padding everywhere. */
export const CARD = "rounded-2xl border border-border bg-surface shadow-sm shadow-black/[0.03] dark:shadow-none";
export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
export const BTN_PRIMARY = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-sm shadow-accent/20 transition-colors hover:bg-accent-hover ${FOCUS}`;
export const BTN_GHOST = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground transition-colors hover:bg-background ${FOCUS}`;
/** Small icon tile used in card headers. */
export const ICON_TILE = "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl";

export function plural(n: number, word: string, pluralWord = `${word}s`) {
  return `${n.toLocaleString("en-IN")} ${n === 1 ? word : pluralWord}`;
}

export function ProgressBar({
  percent,
  label,
  barClass = "bg-accent",
  className = "h-1.5",
}: {
  percent: number;
  label: string;
  barClass?: string;
  className?: string;
}) {
  const value = Math.round(clampPercent(percent));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full overflow-hidden rounded-full bg-border ${className}`}
    >
      <div className={`h-full rounded-full ${barClass}`} style={{ width: `${value}%` }} />
    </div>
  );
}

/** SVG progress ring with the percentage in the middle. */
export function ProgressRing({
  percent,
  size = 64,
  stroke = 6,
  label,
  strokeClass = "stroke-accent",
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label: string;
  strokeClass?: string;
}) {
  const value = Math.round(clampPercent(percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${value}% complete`}
    >
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-border" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (value / 100) * c}
          className={strokeClass}
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-foreground"
      >
        {value}%
      </span>
    </div>
  );
}

/** Section title with an optional "see all" link on the right. */
export function SectionHeader({
  id,
  title,
  subtitle,
  href,
  linkLabel,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id={id} className="text-lg font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {href && linkLabel && <SeeAllLink href={href}>{linkLabel}</SeeAllLink>}
    </div>
  );
}

export function SeeAllLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`group inline-flex shrink-0 items-center gap-0.5 rounded-md text-sm font-medium text-muted transition-colors hover:text-foreground ${FOCUS}`}
    >
      {children}
      <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
