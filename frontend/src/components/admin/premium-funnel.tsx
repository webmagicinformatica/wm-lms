import Link from "next/link";

export type FunnelStep = {
  key: string;
  label: string;
  count: number;
  hint: string;
  /** Label of the earlier step the conversion is measured against. */
  compared_to: string | null;
  /** True when that earlier step is the one just above. */
  adjacent: boolean;
  /** False when this step can include people outside its base step. */
  subset: boolean;
  /** % of that step, capped at 100 (null for the first step or when it was 0). */
  step_percent: number | null;
  /** % of visitors (null for visitors themselves). */
  overall_percent: number | null;
};

export type FunnelSource = {
  source: string;
  label: string;
  clicks: number;
  people: number;
  signed_in: number;
  paid: number;
  conversion_percent: number | null;
};

export type PremiumFunnelData = {
  days: number;
  start_date: string;
  end_date: string;
  steps: FunnelStep[];
  clicks_total: number;
  click_people: number;
  passes: number;
  renewals: number;
  sources: FunnelSource[];
  unattributed_paid: number;
  attribution_days: number;
};

const RANGES = [7, 30, 90] as const;
const nf = new Intl.NumberFormat("en-IN");

function pct(value: number | null) {
  return value === null ? "—" : `${value}%`;
}

/** How a step's % reads under its bar. */
function comparison(step: FunnelStep) {
  const value = pct(step.step_percent);
  if (step.key === "premium_clicks") return `${value} of visitors (anyone can click)`;
  if (step.key === "paid") return `${value} of people who clicked Get Premium went on to buy`;
  return step.adjacent ? `${value} of ${step.compared_to}` : `${value} of ${step.compared_to} (not the step above)`;
}

/**
 * Admin → Analytics "Premium funnel" (P6-03). Server-rendered: range pills are
 * links that swap `?funnel=` and keep the page's own range params.
 * One hue (accent) for every bar. Each bar is scaled to the step it is
 * compared with (visitors = full width), so later steps stay readable
 * instead of being slivers next to Visitors; the count and the % are always
 * labelled in text (never colour alone). Sources are a table on wider
 * screens and cards on phones.
 */
export function PremiumFunnel({ data, linkParams }: { data: PremiumFunnelData; linkParams: Record<string, string> }) {
  const showUnattributed = data.unattributed_paid > 0;

  return (
    <section aria-labelledby="premium-funnel-heading" className="flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="premium-funnel-heading" className="text-lg font-semibold">
            Premium funnel
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            From first visit to a paid pass, {data.start_date} to {data.end_date} (India time).
          </p>
        </div>
        <nav aria-label="Funnel range" className="flex gap-1 rounded-md border border-border p-1">
          {RANGES.map((days) => {
            const params = new URLSearchParams({ ...linkParams, funnel: String(days) });
            const active = data.days === days;
            return (
              <Link
                key={days}
                href={`/admin/analytics?${params.toString()}#premium-funnel-heading`}
                aria-current={active ? "true" : undefined}
                scroll={false}
                className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                  active ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-background"
                }`}
              >
                {days} days
              </Link>
            );
          })}
        </nav>
      </div>

      <p className="-mt-2 text-xs text-muted">
        Each bar shows the step as a share of the step it is compared with, so it reads as a conversion rate. Visitors
        and Get Premium clicks are counted per person per day; the other steps count people.
      </p>

      <ol className="flex flex-col gap-3">
        {data.steps.map((step, index) => {
          const share = index === 0 ? (step.count > 0 ? 100 : 0) : (step.step_percent ?? 0);
          const width = step.count > 0 ? Math.max(share, 1.5) : 0;
          return (
            <li key={step.key} className="flex flex-col gap-1.5">
              {index > 0 && step.compared_to && (
                <span className="text-xs text-muted">
                  <span aria-hidden="true">{step.adjacent ? "↓ " : "↳ "}</span>
                  {comparison(step)}
                </span>
              )}
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex min-w-0 items-baseline justify-between gap-3 sm:w-56 sm:shrink-0 sm:flex-col sm:items-start sm:gap-0">
                  <span className="text-sm font-medium text-foreground">{step.label}</span>
                  <span className="text-xs text-muted sm:hidden">{nf.format(step.count)}</span>
                  <span className="hidden text-xs text-muted sm:block">{step.hint}</span>
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div
                    className="h-6 min-w-0 flex-1 rounded bg-background"
                    title={`${step.label}: ${nf.format(step.count)}${index > 0 ? ` (${comparison(step)})` : ""}`}
                  >
                    <div className="h-6 rounded bg-accent" style={{ width: `${width}%` }} />
                  </div>
                  <span className="hidden w-16 shrink-0 text-right text-sm font-semibold tabular-nums sm:block">
                    {nf.format(step.count)}
                  </span>
                  <span className="w-12 shrink-0 text-right text-sm font-medium tabular-nums">
                    {index === 0 ? "" : pct(step.step_percent)}
                  </span>
                </div>
              </div>
              <span className="text-xs text-muted sm:hidden">{step.hint}</span>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-3">
        <div>
          <h3 className="text-base font-semibold">By source</h3>
          <p className="text-xs text-muted">
            {"The "}
            <code>from=</code>
            {` tag of the Get Premium link that was clicked. A buyer counts for their last tracked click in the ${data.attribution_days} days before paying; paid = people who bought, conversion = paid ÷ people who clicked. Unknown tags are grouped as “Other / untagged”.`}
          </p>
        </div>
        {data.sources.length === 0 && (
          <p className="rounded-lg bg-background p-4 text-sm text-muted">
            No Get Premium clicks in this period yet. Clicks are counted from now on, on every Get Premium and Upgrade
            link.
          </p>
        )}

        {(data.sources.length > 0 || showUnattributed) && (
          <>
            {/* Phones: one card per source, Paid and Conversion up front. */}
            <ul className="flex flex-col gap-2 sm:hidden">
              {data.sources.map((row) => (
                <li key={row.source} className="rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block break-words text-sm font-medium text-foreground">{row.label}</span>
                      <span className="block break-all text-xs text-muted">{row.source}</span>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block text-sm font-semibold tabular-nums">
                        {nf.format(row.paid)} paid
                      </span>
                      <span className="block text-xs text-muted tabular-nums">{pct(row.conversion_percent)} conversion</span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-muted tabular-nums">
                    {nf.format(row.clicks)} {row.clicks === 1 ? "click" : "clicks"} · {nf.format(row.people)}{" "}
                    {row.people === 1 ? "person" : "people"}
                    {row.signed_in > 0 ? ` (${nf.format(row.signed_in)} signed in)` : ""}
                  </p>
                </li>
              ))}
              {showUnattributed && (
                <li className="rounded-lg border border-dashed border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-sm font-medium text-foreground">No tracked click</span>
                      <span className="block text-xs text-muted">e.g. clicked before signing in, or a renewal</span>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">
                      {nf.format(data.unattributed_paid)} paid
                    </span>
                  </div>
                </li>
              )}
            </ul>

            <div className="hidden sm:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted">
                    <th scope="col" className="py-2 pr-3 font-medium">Source</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">Clicks</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">People</th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">Paid</th>
                    <th scope="col" className="py-2 text-right font-medium">Conversion</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sources.map((row) => (
                    <tr key={row.source} className="border-b border-border last:border-0">
                      <td className="py-2 pr-3">
                        <span className="block font-medium text-foreground">{row.label}</span>
                        <span className="block text-xs text-muted">{row.source}</span>
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{nf.format(row.clicks)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {nf.format(row.people)}
                        {row.signed_in > 0 && (
                          <span className="block text-xs text-muted">{nf.format(row.signed_in)} signed in</span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-right font-semibold tabular-nums">{nf.format(row.paid)}</td>
                      <td className="py-2 text-right tabular-nums">{pct(row.conversion_percent)}</td>
                    </tr>
                  ))}
                  {showUnattributed && (
                    <tr>
                      <td className="py-2 pr-3">
                        <span className="block font-medium text-foreground">No tracked click</span>
                        <span className="block text-xs text-muted">e.g. clicked before signing in, or a renewal</span>
                      </td>
                      <td className="py-2 pr-3 text-right text-muted">—</td>
                      <td className="py-2 pr-3 text-right text-muted">—</td>
                      <td className="py-2 pr-3 text-right font-semibold tabular-nums">
                        {nf.format(data.unattributed_paid)}
                      </td>
                      <td className="py-2 text-right text-muted">—</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="text-xs text-muted">
          {nf.format(data.clicks_total)} Get Premium {data.clicks_total === 1 ? "click" : "clicks"} by{" "}
          {nf.format(data.click_people)} {data.click_people === 1 ? "person" : "people"};{" "}
          {nf.format(data.passes)} paid {data.passes === 1 ? "pass" : "passes"} ({nf.format(data.passes - data.renewals)} new,{" "}
          {nf.format(data.renewals)} {data.renewals === 1 ? "renewal" : "renewals"}).
        </p>
      </div>
    </section>
  );
}
