import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AnalyticsRangeKey } from "@/lib/types";
import { AnalyticsRangePicker } from "@/components/admin/analytics-range-picker";
import { TrafficChart } from "@/components/admin/traffic-chart";

export const metadata: Metadata = { title: "Website traffic" };

type Audience = "people" | "bots" | "all";
type Totals = {
  people: number;
  people_page_views: number;
  named_bots: number;
  likely_bots: number;
  bots: number;
  bot_page_views: number;
};
type Row = { label: string; count: number };
type TrafficSummary = {
  start: string;
  end: string;
  audience: Audience;
  totals: Totals;
  previous: Totals;
  days: { day: string; people: number; people_page_views: number; bots: number; bot_page_views: number }[];
  top_pages: Row[];
  landing_pages: Row[];
  referrers: Row[];
};

const AUDIENCES: { key: Audience; label: string }[] = [
  { key: "people", label: "People" },
  { key: "bots", label: "Bots" },
  { key: "all", label: "All" },
];
const RANGES: AnalyticsRangeKey[] = ["7d", "30d", "90d", "custom"];

const n = (v: number) => v.toLocaleString("en-IN");
const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

/** Admin › Website traffic (TR-03): who visited, filtered to people, bots or both. */
export default async function AdminTrafficPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; start_date?: string; end_date?: string; audience?: string }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const isDay = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
  let range = (RANGES.includes(params.range as AnalyticsRangeKey) ? params.range : "7d") as AnalyticsRangeKey;
  // A custom range needs two real dates; anything else shows the last 7 days.
  if (range === "custom" && !(isDay(params.start_date) && isDay(params.end_date))) range = "7d";
  const audience = (AUDIENCES.some((a) => a.key === params.audience) ? params.audience : "people") as Audience;

  const query = new URLSearchParams({ range, audience });
  if (range === "custom") {
    query.set("start_date", params.start_date!);
    query.set("end_date", params.end_date!);
  }
  const data = await apiFetch<TrafficSummary>(`/api/admin/traffic?${query.toString()}`);
  const t = data.totals;
  const p = data.previous;

  const visitors = audience === "people" ? t.people : audience === "bots" ? t.bots : t.people + t.bots;
  const prevVisitors = audience === "people" ? p.people : audience === "bots" ? p.bots : p.people + p.bots;
  const views =
    audience === "people" ? t.people_page_views : audience === "bots" ? t.bot_page_views : t.people_page_views + t.bot_page_views;
  const prevViews =
    audience === "people" ? p.people_page_views : audience === "bots" ? p.bot_page_views : p.people_page_views + p.bot_page_views;
  const everyone = t.people + t.bots;
  const botShare = everyone ? Math.round((t.bots / everyone) * 100) : 0;

  const rangeKeep: Record<string, string> = { audience };
  const audienceHref = (key: Audience) => {
    const q = new URLSearchParams({ range, audience: key });
    if (range === "custom") {
      q.set("start_date", data.start);
      q.set("end_date", data.end);
    }
    return `/admin/traffic?${q.toString()}`;
  };
  const who = audience === "people" ? "people" : audience === "bots" ? "bots" : "everyone";

  return (
    <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Website traffic</h1>
        <p className="text-sm text-muted">
          {dayLabel(data.start)} to {dayLabel(data.end)} (India time).{" "}
          <span className="whitespace-nowrap">
            Bots were {botShare}% of all visitors.
          </span>
        </p>
      </div>

      {/* Filters in one row above the numbers: who, then when. */}
      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Show" className="flex gap-1 rounded-md border border-border p-1">
          {AUDIENCES.map((a) => (
            <Link
              key={a.key}
              href={audienceHref(a.key)}
              aria-current={audience === a.key ? "page" : undefined}
              className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                audience === a.key ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-background"
              }`}
            >
              {a.label}
            </Link>
          ))}
        </nav>
        <AnalyticsRangePicker
          range={range}
          startDate={data.start}
          endDate={data.end}
          basePath="/admin/traffic"
          keep={rangeKeep}
        />
      </div>

      {/* Visitors and page views follow the filter; the other side stays in view
          (Bots on People, People on Bots, both on All), never the same number twice. */}
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4">
        <Tile label={`Visitors (${who})`} value={visitors} previous={prevVisitors} />
        <Tile label={`Page views (${who})`} value={views} previous={prevViews} />
        {audience !== "people" && (
          <Tile label="People" value={t.people} previous={p.people} note="named and likely bots left out" />
        )}
        {audience !== "bots" && (
          <Tile
            label={audience === "people" ? "Bots (not counted above)" : "Bots"}
            value={t.bots}
            previous={p.bots}
            note={`${n(t.named_bots)} named · ${n(t.likely_bots)} likely`}
            neutral
          />
        )}
        {audience === "bots" && (
          <Tile
            label="Named bots"
            value={t.named_bots}
            previous={p.named_bots}
            note={`plus ${n(t.likely_bots)} likely (one look at login or sign-up)`}
            neutral
          />
        )}
      </div>

      <section aria-labelledby="per-day" className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:p-5">
        <h2 id="per-day" className="text-base font-semibold">
          Visitors per day
        </h2>
        <TrafficChart days={data.days.map((d) => ({ day: d.day, people: d.people, bots: d.bots }))} show={audience} />
        <details className="group text-sm">
          <summary className="cursor-pointer select-none font-medium text-foreground underline decoration-accent decoration-2 underline-offset-4 [&::-webkit-details-marker]:hidden">
            Show as a table
          </summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[320px] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th scope="col" className="py-1.5 pr-3 font-medium">Day</th>
                  <th scope="col" className="py-1.5 pr-3 text-right font-medium">People</th>
                  <th scope="col" className="py-1.5 pr-3 text-right font-medium">Their pages</th>
                  <th scope="col" className="py-1.5 pr-3 text-right font-medium">Bots</th>
                  <th scope="col" className="py-1.5 text-right font-medium">Their pages</th>
                </tr>
              </thead>
              <tbody>
                {[...data.days].reverse().map((d) => (
                  <tr key={d.day} className="border-t border-border">
                    <td className="py-1.5 pr-3 whitespace-nowrap">{dayLabel(d.day)}</td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">{n(d.people)}</td>
                    <td className="py-1.5 pr-3 text-right tabular-nums text-muted">{n(d.people_page_views)}</td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">{n(d.bots)}</td>
                    <td className="py-1.5 text-right tabular-nums text-muted">{n(d.bot_page_views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">
        <RankList title="Top pages" unit="views" rows={data.top_pages} empty={`No page views from ${who} in these days.`} />
        <RankList title="Landing pages" unit="visitors" rows={data.landing_pages} empty="Nobody landed on the site in these days." />
        <RankList
          title="Where visitors came from"
          unit="visitors"
          rows={data.referrers}
          empty="No visits from other sites: direct visits, bookmarks or apps."
        />
      </div>

      <section className="rounded-xl border border-border bg-surface p-4 text-sm text-muted sm:p-5">
        <h2 className="mb-2 text-base font-semibold text-foreground">How bots are told apart</h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5">
          <li>
            <strong className="text-foreground">Named bots</strong> say so in their browser name (Googlebot, Bingbot,
            link previews, monitoring), or the browser reports it is driven by automation.
          </li>
          <li>
            <strong className="text-foreground">Likely bots</strong> pose as an ordinary browser, but their whole day
            was one look at the login or sign-up page, arriving from no other site. Crawlers that follow links to
            lessons end up there. A real person who opens only the login page and leaves is counted here too, so
            people may be slightly undercounted.
          </li>
          <li>Staff pages (admin, instructor) are never counted. No IP address is stored.</li>
        </ul>
      </section>
    </main>
  );
}

function Tile({
  label,
  value,
  previous,
  note,
  neutral = false,
}: {
  label: string;
  value: number;
  previous: number;
  note?: string;
  neutral?: boolean;
}) {
  const diff = value - previous;
  const pct = previous ? Math.round((diff / previous) * 100) : null;
  const tone = neutral || diff === 0 ? "text-muted" : diff > 0 ? "text-success" : "text-danger";
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg border border-border bg-surface p-4">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-2xl font-semibold tabular-nums">{n(value)}</span>
      <span className={`text-xs ${tone}`}>
        {diff === 0
          ? "same as the days before"
          : `${diff > 0 ? "▲" : "▼"} ${n(Math.abs(diff))}${pct !== null ? ` (${Math.abs(pct)}%)` : ""} vs the days before`}
      </span>
      {note && <span className="text-xs text-muted">{note}</span>}
    </div>
  );
}

function RankList({ title, unit, rows, empty }: { title: string; unit: string; rows: Row[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.label} className="flex min-w-0 flex-col gap-1">
              <div className="flex min-w-0 items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-mono text-xs text-foreground" title={r.label}>
                  {r.label}
                </span>
                <span className="shrink-0 tabular-nums text-foreground">
                  {n(r.count)} <span className="text-xs text-muted">{unit}</span>
                </span>
              </div>
              <span className="h-1 rounded-full bg-border">
                <span className="block h-1 rounded-full bg-accent" style={{ width: `${(r.count / max) * 100}%` }} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
