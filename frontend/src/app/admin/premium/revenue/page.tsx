import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { AdminPageTabs } from "@/components/admin/admin-page-tabs";
import { StatTile } from "@/components/admin/stat-tile";
import { apiFetch } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import { formatMoney } from "@/lib/format-money";
import { PERIOD_LABELS, PREMIUM_TABS, type PremiumRevenue } from "../premium-shared";

export const metadata: Metadata = { title: "Premium revenue" };

function changePercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

const passes = (n: number) => `${n} pass${n === 1 ? "" : "es"}`;

/** Single-series bars (one hue: magnitude over time), hover/focus shows the
 * month's figures; the table below carries the same numbers for screen readers. */
function SalesByMonth({ data, currency }: { data: PremiumRevenue["by_month"]; currency: string }) {
  const max = Math.max(...data.map((d) => Number(d.amount)), 0);
  if (max === 0) {
    return <p className="py-10 text-center text-sm text-muted">No Premium passes sold in the last 12 months yet.</p>;
  }
  return (
    <div aria-hidden="true">
      <div className="flex h-44 items-end gap-1 border-b border-border sm:gap-2">
        {data.map((d) => {
          const value = Number(d.amount);
          const pct = value > 0 ? Math.max((value / max) * 100, 3) : 0;
          return (
            <div key={d.month} className="group relative flex h-full flex-1 items-end justify-center">
              <div
                className="w-full max-w-10 rounded-t bg-accent transition-opacity group-hover:opacity-80"
                style={{ height: `${pct}%` }}
                title={`${d.label}: ${formatMoney(d.amount, currency)} · ${passes(d.count)}`}
              />
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md border border-border bg-surface px-2 py-1 text-xs shadow-md group-hover:block">
                <span className="font-semibold">{formatMoney(d.amount, currency)}</span>
                <span className="block text-muted">
                  {d.label} · {passes(d.count)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-1 sm:gap-2">
        {data.map((d, i) => (
          <span
            key={d.month}
            className={`flex-1 text-center text-[11px] text-muted ${i % 2 === 1 ? "max-sm:invisible" : ""}`}
          >
            {d.label.slice(0, 3)}
          </span>
        ))}
      </div>
    </div>
  );
}

export default async function AdminPremiumRevenuePage() {
  await requireRole("ADMIN");
  const revenue = await apiFetch<PremiumRevenue>("/api/admin/premium/revenue");
  const cur = revenue.currency;
  const thisMonth = Number(revenue.this_month.amount);
  const lastMonth = Number(revenue.last_month.amount);
  const mixTotal = revenue.mix.reduce((sum, m) => sum + m.count, 0);
  const latestFirst = [...revenue.by_month].reverse();

  return (
    <AdminPage
      title="Premium"
      description={
        <>
          Premium Career sales from paid orders: one-time passes, and each monthly auto-pay payment (one order per month
          paid). Passes don&apos;t renew, so this is sales, not recurring revenue. Mock tests are part of Premium, so they count here; pack sales from before (or while Premium is
          switched off) and course sales are in{" "}
          <Link href="/admin/orders" className="text-accent underline">Orders</Link>.
        </>
      }
      tabs={<AdminPageTabs tabs={PREMIUM_TABS} />}
    >
      <section aria-labelledby="sales-heading" className="flex flex-col gap-3">
        <h2 id="sales-heading" className="text-base font-semibold">Pass sales</h2>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatTile
            label={`This month · ${passes(revenue.this_month.count)}`}
            value={formatMoney(revenue.this_month.amount, cur)}
            changePercent={changePercent(thisMonth, lastMonth)}
          />
          <StatTile label={`Last month · ${passes(revenue.last_month.count)}`} value={formatMoney(revenue.last_month.amount, cur)} />
          <StatTile
            label={`Last 12 months · ${passes(revenue.last_12_months.count)}`}
            value={formatMoney(revenue.last_12_months.amount, cur)}
          />
          <StatTile label={`All time · ${passes(revenue.all_time.count)}`} value={formatMoney(revenue.all_time.amount, cur)} />
        </div>
      </section>

      <section aria-labelledby="members-heading" className="flex flex-col gap-3">
        <h2 id="members-heading" className="text-base font-semibold">Members</h2>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Link href="/admin/premium?show=active" className="flex rounded-md focus-visible:outline-2 focus-visible:outline-accent [&>div]:hover:border-foreground/30">
            <StatTile label="Active members" value={String(revenue.active_members)} />
          </Link>
          <Link href="/admin/premium?show=expiring" className="flex rounded-md focus-visible:outline-2 focus-visible:outline-accent [&>div]:hover:border-foreground/30">
            <StatTile label="Expiring in the next 7 days" value={String(revenue.expiring_7d)} />
          </Link>
          <StatTile label="Learners who bought a pass" value={String(revenue.buyers)} />
          <StatTile label="Repeat buyers (2+ passes)" value={String(revenue.repeat_buyers)} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section aria-labelledby="month-heading" className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 xl:col-span-2">
          <div>
            <h2 id="month-heading" className="font-semibold">Sales by month</h2>
            <p className="text-xs text-muted">Last 12 months, India time. Hover a bar for its figures.</p>
          </div>
          <SalesByMonth data={revenue.by_month} currency={cur} />
          <details className="text-sm">
            <summary className="cursor-pointer text-accent">Show as a table</summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <caption className="sr-only">Premium pass sales by month, newest first</caption>
                <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-medium">Month</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">Sales</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">Passes</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">Auto-pay</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">30-day</th>
                    <th scope="col" className="py-2 text-right font-medium">1-year</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {latestFirst.map((m) => (
                    <tr key={m.month}>
                      <th scope="row" className="py-2 pr-3 font-normal">{m.label}</th>
                      <td className="py-2 pr-3 text-right">{formatMoney(m.amount, cur)}</td>
                      <td className="py-2 pr-3 text-right">{m.count}</td>
                      <td className="py-2 pr-3 text-right">{m.autopay_count ?? 0}</td>
                      <td className="py-2 pr-3 text-right">{m.monthly_count}</td>
                      <td className="py-2 text-right">{m.yearly_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        <section aria-labelledby="mix-heading" className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
          <div>
            <h2 id="mix-heading" className="font-semibold">How members pay</h2>
            <p className="text-xs text-muted">Payments in the last 12 months: auto-pay months, 30-day and 1-year passes.</p>
          </div>
          {mixTotal === 0 ? (
            <p className="py-6 text-center text-sm text-muted">Nothing sold yet.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {revenue.mix.map((m) => {
                const share = Math.round((m.count / mixTotal) * 100);
                return (
                  <li key={m.period} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium">{PERIOD_LABELS[m.period]}{m.period === "auto-pay" ? "" : " pass"}</span>
                      <span className="tabular-nums text-muted">
                        {share}% · {passes(m.count)} · {formatMoney(m.amount, cur)}
                      </span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-background"
                      role="meter"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={share}
                      aria-label={`${PERIOD_LABELS[m.period]} passes: ${share}% of passes sold`}
                    >
                      <div className="h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AdminPage>
  );
}
