/** Progress percents come from the backend, but clamp anyway so a counting
 * bug can never render "120% complete" or overflow a progress bar. */
export function clampPercent(percent: number): number {
  return Math.max(0, Math.min(100, percent));
}

export function formatDuration(totalSeconds: number): string | null {
  if (totalSeconds <= 0) return null;
  // Round the total first, then split it, so 4 h 59.9 min reads "5 hr", not "4 hr 60 min".
  const totalMinutes = Math.round(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} hr`;
  return `${hours} hr ${minutes} min`;
}

export function formatClockDuration(totalSeconds: number): string {
  const rounded = Math.round(totalSeconds);
  const minutes = Math.floor(rounded / 60);
  const seconds = rounded % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/** Compact form for tight spaces (section header badges etc): "4m", "4h", "1h 20m". */
export function formatCompactDuration(totalSeconds: number): string | null {
  if (totalSeconds <= 0) return null;
  // Round the total first, then split it, so 4 h 59.9 min reads "5h", not "4h 60m".
  const totalMinutes = Math.round(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  FREELANCE: "Freelance",
};

export function formatEmploymentType(type: string): string {
  return EMPLOYMENT_TYPE_LABELS[type] ?? type.replace("_", " ");
}

const CURRENCY_SYMBOLS: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

/** "₹12 – 18 LPA" for INR (the common Indian job-listing convention), or a
 * plain "$80,000 – $120,000" range for other currencies. Either bound alone
 * still renders (e.g. "₹12+ LPA" / "Up to ₹18 LPA"). Null if neither is set. */
export function formatSalaryRange(
  min: string | null,
  max: string | null,
  currency: string,
): string | null {
  if (!min && !max) return null;
  const symbol = CURRENCY_SYMBOLS[currency] ?? `${currency} `;

  if (currency === "INR") {
    const toLpa = (v: string) => (Number(v) / 100000).toFixed(Number(v) % 100000 === 0 ? 0 : 1);
    if (min && max) return `${symbol}${toLpa(min)} – ${toLpa(max)} LPA`;
    if (min) return `${symbol}${toLpa(min)}+ LPA`;
    return `Up to ${symbol}${toLpa(max!)} LPA`;
  }

  const fmt = (v: string) => `${symbol}${Number(v).toLocaleString()}`;
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  if (min) return `${fmt(min)}+`;
  return `Up to ${fmt(max!)}`;
}

/** "3 – 5 years", "5+ years", "Up to 2 years". Null if neither bound is set. */
export function formatExperienceRange(min: number | null, max: number | null): string | null {
  if (min == null && max == null) return null;
  if (min != null && max != null) return `${min} – ${max} yrs`;
  if (min != null) return `${min}+ yrs`;
  return `Up to ${max} yrs`;
}

/** "Today", "Yesterday", "5 days ago", "3 weeks ago" -- for post/publish dates. */
export function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks} week${weeks === 1 ? "" : "s"} ago`;
  }
  const months = Math.floor(diffDays / 30);
  return `${months} month${months === 1 ? "" : "s"} ago`;
}
