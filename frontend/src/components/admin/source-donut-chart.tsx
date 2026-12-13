import { SourceBreakdown } from "@/lib/types";

/**
 * Categorical identity (enrollment source), not magnitude -- fixed hue
 * order per source, never reassigned by data order. Colors are the
 * dataviz-skill categorical slots 1/2/3, validated against this app's
 * actual light/dark surfaces (see /admin/analytics build notes); each
 * slot is a CSS custom property with a `dark:` override (Tailwind v4
 * arbitrary-property syntax) so one set of arcs serves both themes.
 * Legend is always shown (>= 2 series); values are direct-labeled so
 * identity never rides on color alone; native <title> gives the
 * per-segment hover tooltip, same convention as the other admin charts.
 */
const SOURCE_META: Record<string, { varClass: string; varName: string; label: string }> = {
  FREE: { varClass: "[--source-free:#2a78d6] dark:[--source-free:#3987e5]", varName: "--source-free", label: "Free" },
  MANUAL: {
    varClass: "[--source-manual:#1baf7a] dark:[--source-manual:#199e70]",
    varName: "--source-manual",
    label: "Manual",
  },
  PAID: { varClass: "[--source-paid:#eda100] dark:[--source-paid:#c98500]", varName: "--source-paid", label: "Paid" },
  // Courses Premium members started (not sales).
  PREMIUM: {
    varClass: "[--source-premium:#8b5cf6] dark:[--source-premium:#a78bfa]",
    varName: "--source-premium",
    label: "Premium",
  },
};
const FALLBACK = {
  varClass: "[--source-fallback:#94a3b8] dark:[--source-fallback:#64748b]",
  varName: "--source-fallback",
};

function metaFor(source: string) {
  return SOURCE_META[source] ?? { ...FALLBACK, label: source };
}

function buildSegments(data: SourceBreakdown[], circumference: number, total: number) {
  return data.reduce<{ source: string; count: number; dasharray: string; dashoffset: number; offset: number }[]>(
    (acc, d) => {
      const priorOffset = acc.length ? acc[acc.length - 1].offset : 0;
      const segmentLength = total ? (d.count / total) * circumference : 0;
      acc.push({
        source: d.source,
        count: d.count,
        dasharray: `${segmentLength} ${circumference - segmentLength}`,
        dashoffset: -priorOffset,
        offset: priorOffset + segmentLength,
      });
      return acc;
    },
    [],
  );
}

export function SourceDonutChart({ data }: { data: SourceBreakdown[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-muted">No enrollment data yet.</p>;
  }

  const total = data.reduce((sum, d) => sum + d.count, 0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const segments = buildSegments(data, circumference, total);
  const varClasses = data.map((d) => metaFor(d.source).varClass).join(" ");

  return (
    <div className={`flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-center ${varClasses}`}>
      <svg width={140} height={140} viewBox="0 0 100 100" className="shrink-0 -rotate-90">
        {segments.map((seg) => {
          const meta = metaFor(seg.source);
          return (
            // No per-segment hover tooltip here (a nested SVG <title> hoists
            // to <head> under this Next.js version's React 19 metadata
            // support and breaks hydration; the plain `title` attribute
            // isn't in SVGProps' typings). The always-visible legend below
            // gives the same value/percent directly, so nothing is lost.
            <circle
              key={seg.source}
              cx={50}
              cy={50}
              r={radius}
              fill="none"
              stroke={`var(${meta.varName})`}
              strokeWidth={16}
              strokeDasharray={seg.dasharray}
              strokeDashoffset={seg.dashoffset}
              aria-label={`${meta.label}: ${seg.count} (${total ? Math.round((seg.count / total) * 100) : 0}%)`}
            />
          );
        })}
      </svg>

      <div className="flex flex-col gap-2">
        {data.map((d) => (
          <div key={d.source} className="flex items-center gap-2 text-sm">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: `var(${metaFor(d.source).varName})` }}
            />
            <span className="text-foreground">{metaFor(d.source).label}</span>
            <span className="text-muted">
              {d.count} ({total ? Math.round((d.count / total) * 100) : 0}%)
            </span>
          </div>
        ))}
      </div>

      <details className="w-full text-xs">
        <summary className="cursor-pointer text-muted hover:text-foreground">View as table</summary>
        <table className="mt-2 w-full text-left">
          <tbody>
            {data.map((d) => (
              <tr key={d.source} className="border-b border-border last:border-0">
                <td className="py-1">{metaFor(d.source).label}</td>
                <td className="py-1">{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
