import Link from "next/link";
import { AnalyticsRangeKey } from "@/lib/types";

const PRESETS: { key: AnalyticsRangeKey; label: string }[] = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
];

/**
 * Pure server-rendered filter: presets are plain links that swap the `range`
 * query param (matches this app's existing searchParams-filter convention,
 * e.g. admin/candidates), custom dates are a native GET form -- no client JS.
 */
export function AnalyticsRangePicker({
  range,
  startDate,
  endDate,
}: {
  range: AnalyticsRangeKey;
  startDate?: string;
  endDate?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex gap-1 rounded-md border border-border p-1">
        {PRESETS.map((preset) => (
          <Link
            key={preset.key}
            href={`/admin/analytics?range=${preset.key}`}
            className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              range === preset.key
                ? "bg-accent text-accent-foreground"
                : "text-foreground hover:bg-background"
            }`}
          >
            {preset.label}
          </Link>
        ))}
      </div>

      <form method="get" className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
        <input type="hidden" name="range" value="custom" />
        <input
          type="date"
          name="start_date"
          defaultValue={startDate}
          required
          className="min-w-0 flex-1 rounded-md border border-border bg-surface px-2 py-1.5 text-sm sm:flex-none"
        />
        <span className="text-sm text-muted">to</span>
        <input
          type="date"
          name="end_date"
          defaultValue={endDate}
          required
          className="min-w-0 flex-1 rounded-md border border-border bg-surface px-2 py-1.5 text-sm sm:flex-none"
        />
        <button
          type="submit"
          className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
            range === "custom"
              ? "border-accent bg-accent text-accent-foreground"
              : "border-border text-foreground hover:bg-background"
          }`}
        >
          Apply
        </button>
      </form>
    </div>
  );
}
