/**
 * changePercent: null renders no trend (e.g. no prior-period data yet).
 * Status colors are the dataviz-skill "good"/"critical" steps, validated
 * against this app's actual light/dark surfaces -- paired with an
 * up/down glyph so the signal never rides on color alone.
 */
export function StatTile({
  label,
  value,
  changePercent,
}: {
  label: string;
  value: string;
  changePercent?: number | null;
}) {
  return (
    <div className="flex-1 rounded-md border border-border bg-surface p-4">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
      {changePercent !== undefined && changePercent !== null && (
        <div
          className={`mt-1 text-xs font-medium ${
            changePercent >= 0 ? "text-[#0ca30c]" : "text-[#d03b3b]"
          }`}
        >
          {changePercent >= 0 ? "▲" : "▼"} {Math.abs(changePercent)}% vs. prior period
        </div>
      )}
    </div>
  );
}
