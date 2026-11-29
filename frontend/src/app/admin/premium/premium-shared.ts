/** Shared bits of Admin > Premium (Members, Plan & prices, Revenue). */

export const PREMIUM_TABS = [
  { label: "Members", href: "/admin/premium" },
  { label: "Plan & prices", href: "/admin/premium/plan" },
  { label: "Revenue", href: "/admin/premium/revenue" },
];

export type MemberStatus = "active" | "expiring" | "expired" | "cancelled";
export type MemberFilter = "active" | "expiring" | "expired" | "all";
export type MemberPeriod = "30-day" | "1-year" | "custom";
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
  by_month: { month: string; label: string; amount: string; count: number; monthly_count: number; yearly_count: number }[];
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
  custom: "Custom",
};

/** Only paths inside this area are accepted as a post-action return target. */
export function safeReturnTo(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value : "";
  return path.startsWith("/admin/premium") && !path.startsWith("//") ? path : "/admin/premium";
}

/** `path` with a fresh ?notice= or ?error= flash (any old one removed). */
export function withNotice(path: string, key: "notice" | "error", message: string): string {
  const url = new URL(path, "http://local");
  url.searchParams.delete("notice");
  url.searchParams.delete("error");
  url.searchParams.set(key, message);
  return `${url.pathname}${url.search}`;
}
