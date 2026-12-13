/**
 * Small building blocks shared by the AI course studio pages: the button and
 * field classes used across the admin, a progress bar and the spend meter.
 * No "use client": server pages and client components both use these.
 */
import Link from "next/link";

import { inr, num, ordinal, type StudioUsage } from "@/lib/course-studio";

export const BTN =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";
export const BTN_PRIMARY = `${BTN} bg-accent text-accent-foreground hover:bg-accent-hover`;
export const BTN_SECONDARY = `${BTN} border border-border bg-surface text-foreground hover:bg-background`;
export const BTN_DANGER = `${BTN} border border-danger/40 text-danger hover:bg-danger/10`;
export const BTN_SMALL =
  "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60";

export const INPUT =
  "w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none";
export const CARD = "rounded-xl border border-border bg-surface p-4 sm:p-5";

export function ProgressBar({
  value,
  max,
  tone = "accent",
  label,
}: {
  value: number;
  max: number;
  tone?: "accent" | "warning" | "danger" | "success";
  label: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fill = { accent: "bg-accent", warning: "bg-warning", danger: "bg-danger", success: "bg-success" }[tone];
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className="h-2 w-full overflow-hidden rounded-full bg-background ring-1 ring-inset ring-border"
    >
      <div className={`h-full rounded-full ${fill} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function meterTone(spent: number, cap: number): "accent" | "warning" | "danger" {
  if (cap <= 0) return "accent";
  if (spent >= cap) return "danger";
  return spent / cap >= 0.8 ? "warning" : "accent";
}

/** Period bounds are instants; the end is exclusive, so show the day before it. */
function shortDate(iso: string, exclusiveEnd = false) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  if (exclusiveEnd) d.setTime(d.getTime() - 1000);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

/** This period's and today's AI spend against the studio's own stops. */
export function SpendMeter({ usage, billingDay, compact = false }: { usage: StudioUsage; billingDay: number; compact?: boolean }) {
  const spent = num(usage.period_spent_inr);
  const cap = num(usage.period_cap_inr);
  const today = num(usage.today_spent_inr);
  const dayCap = num(usage.daily_cap_inr);
  const left = Math.max(0, cap - spent);

  return (
    <section aria-labelledby="spend-title" className={CARD}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="spend-title" className="text-sm font-semibold">
          AI spend this period
        </h2>
        <p className="text-xs text-muted">
          {shortDate(usage.period_start)} – {shortDate(usage.period_end, true)} · credit renews on the {ordinal(billingDay)}
        </p>
      </div>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
        <span className="text-2xl font-semibold tabular-nums">{inr(spent)}</span>
        <span className="text-sm text-muted">of {inr(cap)}</span>
        <span className="ml-auto text-xs text-muted tabular-nums">{inr(left)} left</span>
      </p>
      <div className="mt-2">
        <ProgressBar value={spent} max={cap} tone={meterTone(spent, cap)} label="Spent this period" />
      </div>
      <div className="mt-4 flex flex-col gap-1.5">
        <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span>Today</span>
          <span className="tabular-nums">
            <strong className="font-semibold">{inr(today)}</strong> <span className="text-muted">of {inr(dayCap)}</span>
          </span>
        </p>
        <ProgressBar value={today} max={dayCap} tone={meterTone(today, dayCap)} label="Spent today" />
      </div>
      {!compact && (
        <p className="mt-3 text-xs text-muted">
          Paid from the Azure credit. When either limit is reached, running jobs pause themselves (nothing is lost) and
          carry on when you resume them after the limit resets.{" "}
          <Link href="/admin/course-studio/settings" className="text-accent underline hover:text-accent-hover">
            Change limits
          </Link>
        </p>
      )}
    </section>
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-accent border-t-transparent ${className}`}
    />
  );
}

/** A full-width notice: info is a status, warning and danger are alerts. */
export function Banner({ tone, children }: { tone: "warning" | "danger" | "info"; children: React.ReactNode }) {
  const cls = {
    warning: "border-warning/30 bg-warning/10 text-warning",
    danger: "border-danger/30 bg-danger/10 text-danger",
    info: "border-border bg-surface text-foreground",
  }[tone];
  return (
    <div role={tone === "info" ? "status" : "alert"} className={`rounded-lg border px-4 py-3 text-sm ${cls}`}>
      {children}
    </div>
  );
}
