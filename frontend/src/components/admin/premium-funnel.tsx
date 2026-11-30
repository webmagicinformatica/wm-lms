import Link from "next/link";

export type FunnelStep = {
  key: string;
  label: string;
  count: number;
  hint: string;
  /** Label of the earlier step the conversion is measured against. */
  compared_to: string | null;
  /** % of that step (null for the first step or when it was 0). */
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
  sources: FunnelSource[];
  unattributed_paid: number;
  attribution_days: number;
};

const RANGES = [7, 30, 90] as const;
const nf = new Intl.NumberFormat("en-IN");

function pct(value: number | null) {
  return value === null ? "—" : `${value}%`;
}

/**
 * Admin → Analytics "Premium funnel" (P6-03). Server-rendered: range pills are
 * links that swap `?funnel=` and keep the page's own range params.
 * One hue (accent) for every bar, values labelled directly, step-to-step
 * conversion in text (never colour alone), and a table view per source.
 */
export function PremiumFunnel({ data, linkParams }: { data: PremiumFunnelData; linkParams: Record<string, string> }) {
  const max = Math.max(...data.steps.map((s) => s.count), 1);
  const paid = data.steps.find((s) => s.key === "paid");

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

      <ol className="flex flex-col gap-3">
        {data.steps.map((step, index) => {
          const width = step.count > 0 ? Math.max((step.count / max) * 100, 1.5) : 0;
          return (
            <li key={step.key} className="flex flex-col gap-1.5">
              {index > 0 && step.compared_to && (
                <span className="text-xs text-muted">
                  ↓ {pct(step.step_percent)} of {step.compared_to}
                </span>
              )}
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex min-w-0 items-baseline justify-between gap-3 sm:w-56 sm:shrink-0 sm:flex-col sm:items-start sm:gap-0">
                  <span className="text-sm font-medium text-foreground">{step.label}</span>
                  <span className="text-xs text-muted sm:hidden">{nf.format(step.count)}</span>
                  <span className="hidden text-xs text-muted sm:block">{step.hint}</span>
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="h-6 min-w-0 flex-1 rounded bg-background" title={`${step.label}: ${nf.format(step.count)}`}>
                    <div className="h-6 rounded bg-accent" style={{ width: `${width}%` }} />
                  </div>
                  <span className="hidden w-16 shrink-0 text-right text-sm font-semibold tabular-nums sm:block">
                    {nf.format(step.count)}
                  </span>
                  <span className="w-16 shrink-0 text-right text-xs text-muted tabular-nums">
                    {step.overall_percent === null ? "" : `${pct(step.overall_percent)} of visitors`}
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
            {` tag of the Get Premium link that was clicked. A paid pass counts for the buyer's last tracked click in the ${data.attribution_days} days before paying; conversion = paid passes ÷ people who clicked. Unknown tags are grouped as “Other / untagged”.`}
          </p>
        </div>
        {data.sources.length === 0 ? (
          <p className="rounded-lg bg-background p-4 text-sm text-muted">
            No Get Premium clicks in this period yet. Clicks are counted from now on, on every Get Premium and Upgrade
            link.
          </p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted">
                  <th scope="col" className="py-2 pr-3 font-medium">Source</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Clicks</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">People</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Paid passes</th>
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
                      {row.signed_in > 0 && <span className="block text-xs text-muted">{nf.format(row.signed_in)} signed in</span>}
                    </td>
                    <td className="py-2 pr-3 text-right font-semibold tabular-nums">{nf.format(row.paid)}</td>
                    <td className="py-2 text-right tabular-nums">{pct(row.conversion_percent)}</td>
                  </tr>
                ))}
                {data.unattributed_paid > 0 && (
                  <tr>
                    <td className="py-2 pr-3">
                      <span className="block font-medium text-foreground">No tracked click</span>
                      <span className="block text-xs text-muted">e.g. clicked before signing in</span>
                    </td>
                    <td className="py-2 pr-3 text-right text-muted">—</td>
                    <td className="py-2 pr-3 text-right text-muted">—</td>
                    <td className="py-2 pr-3 text-right font-semibold tabular-nums">{nf.format(data.unattributed_paid)}</td>
                    <td className="py-2 text-right text-muted">—</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {paid && (
          <p className="text-xs text-muted">
            {nf.format(data.clicks_total)} Get Premium clicks in total; {nf.format(paid.count)} paid {paid.count === 1 ? "pass" : "passes"}.
          </p>
        )}
      </div>
    </section>
  );
}
