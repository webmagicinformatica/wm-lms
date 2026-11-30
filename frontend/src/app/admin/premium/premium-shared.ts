/** Shared bits of Admin > Premium (Members, Plan & prices, Revenue). */

export const PREMIUM_TABS = [
  { label: "Members", href: "/admin/premium" },
  { label: "Plan & prices", href: "/admin/premium/plan" },
  { label: "Revenue", href: "/admin/premium/revenue" },
];

export type MemberStatus = "active" | "expiring" | "expired" | "cancelled";
export type MemberFilter = "active" | "expiring" | "expired" | "all";
export type MemberPeriod = "30-day" | "1-year" | "auto-pay" | "custom";
/** Monthly auto-pay (P7) on a member's row; null for a pass. */
export type MemberAutopay = "active" | "pending" | "halted" | "cancelled" | "completed";
export type MemberOnboarding = "done" | "skipped" | "started" | "not_started";

/** GET /api/admin/premium/members row: one per learner (their current pass). */
export type PremiumMember = {
  subscription_id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  status: MemberStatus;
  period: MemberPeriod;
  total_days: number | null;
  started: string;
  ends: string | null;
  /** Set only for a cancelled pass: when access was cut off. */
  cancelled_at: string | null;
  days_left: number | null;
  source: "paid" | "granted";
  passes_bought: number;
  onboarding: MemberOnboarding;
  target_roles: string[];
  summary: string;
  has_cv: boolean;
  note: string | null;
  autopay?: MemberAutopay | null;
  /** The next Razorpay debit while auto-pay is on. */
  next_charge_at?: string | null;
  autopay_payments?: number;
};

export type PremiumMemberPage = {
  items: PremiumMember[];
  total: number;
  page: number;
  page_size: number;
  counts: { all: number; active: number; expiring: number; expired: number };
};

type MoneyCount = { amount: string; count: number };

/** GET /api/admin/premium/revenue: Premium pass sales from paid orders. */
export type PremiumRevenue = {
  currency: string;
  this_month: MoneyCount;
  last_month: MoneyCount;
  last_12_months: MoneyCount;
  all_time: MoneyCount;
  by_month: {
    month: string;
    label: string;
    amount: string;
    count: number;
    monthly_count: number;
    yearly_count: number;
    autopay_count?: number;
  }[];
  mix: { period: MemberPeriod; amount: string; count: number }[];
  active_members: number;
  expiring_7d: number;
  buyers: number;
  repeat_buyers: number;
};

export const MEMBER_FILTERS: { value: MemberFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "expiring", label: "Expiring in 7 days" },
  { value: "expired", label: "Expired" },
];

export const PERIOD_LABELS: Record<MemberPeriod, string> = {
  "30-day": "30-day",
  "1-year": "1-year",
  "auto-pay": "Monthly auto-pay",
  custom: "Custom",
};

export const AUTOPAY_LABELS: Record<MemberAutopay, { label: string; tone: string }> = {
  active: { label: "Auto-pay", tone: "bg-sky-500/10 text-sky-700 dark:text-sky-400" },
  pending: { label: "Auto-pay: payment failed", tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  halted: { label: "Auto-pay: payment failed", tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  cancelled: { label: "Auto-pay off", tone: "bg-background text-muted ring-1 ring-inset ring-border" },
  completed: { label: "Auto-pay ended", tone: "bg-background text-muted ring-1 ring-inset ring-border" },
};

/** Members dates are shown in India time (like the Revenue tab and the
 * backend's SITE_TIMEZONE), so the server-rendered table and the Manage
 * dialog in the browser always agree. */
export const SITE_TIME_ZONE = "Asia/Kolkata";

/** "31 Jan 2027" in India time. */
export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: SITE_TIME_ZONE,
  });
}

/** The onboarding summary ("Situation: …; Target roles: …") as label/value
 * pairs. A part without a label (a "; " inside free text) joins the previous one. */
export function summaryItems(summary: string): { label: string; value: string }[] {
  const items: { label: string; value: string }[] = [];
  for (const part of summary.split("; ")) {
    const at = part.indexOf(": ");
    if (at > 0 && at < 40) items.push({ label: part.slice(0, at), value: part.slice(at + 2) });
    else if (items.length) items[items.length - 1].value += `; ${part}`;
    else if (part.trim()) items.push({ label: "Answers", value: part });
  }
  return items;
}

/** Only paths inside this area are accepted as a post-action return target.
 * Checked after normalising, so "/admin/premium/../..//evil.com" is refused. */
export function safeReturnTo(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value : "";
  const fallback = "/admin/premium";
  if (!path.startsWith("/")) return fallback;
  let url: URL;
  try {
    url = new URL(path, "http://local");
  } catch {
    return fallback;
  }
  const inArea = url.pathname === "/admin/premium" || url.pathname.startsWith("/admin/premium/");
  return url.origin === "http://local" && inArea ? `${url.pathname}${url.search}` : fallback;
}

/** `path` with a fresh ?notice= or ?error= flash (any old one removed). */
export function withNotice(path: string, key: "notice" | "error", message: string): string {
  const url = new URL(path, "http://local");
  url.searchParams.delete("notice");
  url.searchParams.delete("error");
  url.searchParams.set(key, message);
  return `${url.pathname}${url.search}`;
}
