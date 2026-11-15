type Point = { label: string; value: number; display: string };

/**
 * One-series weekly bar strip (server-rendered, no JS). Revenue and
 * enrollments are drawn as two of these stacked small multiples rather than
 * paired bars on one plot, because their scales differ (rupees vs. counts)
 * and a shared/dual axis would misrepresent one of them. Each bar shows its
 * value on hover; a visually hidden table carries the same numbers for
 * keyboard and screen-reader users.
 */
export function WeeklyBarsChart({
  title,
  points,
  barClassName,
  total,
}: {
  title: string;
  points: Point[];
  /** Fill colour as Tailwind classes, light + dark (e.g. "bg-accent"). */
  barClassName: string;
  /** Headline shown beside the title, e.g. the 12-week sum. */
  total: string;
}) {
  const max = Math.max(0, ...points.map((p) => p.value));

  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-foreground">{title}</span>
        <span className="text-muted">{total}</span>
      </figcaption>
      <div aria-hidden="true" className="flex h-28 items-end gap-1 border-b border-border sm:gap-2">
        {points.map((point, index) => {
          const pct = max > 0 ? Math.max((point.value / max) * 100, point.value > 0 ? 3 : 0) : 0;
          return (
            <div key={index} className="group relative flex h-full min-w-0 flex-1 items-end justify-center">
              <div
                className={`w-full max-w-6 rounded-t ${barClassName} ${pct === 0 ? "opacity-0" : ""}`}
                style={{ height: `${pct}%` }}
              />
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground shadow-md group-hover:block">
                {point.label}: {point.display}
              </span>
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" className="flex gap-1 text-[11px] text-muted sm:gap-2">
        {points.map((point, index) => (
          <span
            key={index}
            className={`min-w-0 flex-1 whitespace-nowrap text-center ${index % 3 === 0 ? "" : "max-sm:invisible"}`}
          >
            {point.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title} by week</caption>
        <thead>
          <tr>
            <th scope="col">Week starting</th>
            <th scope="col">{title}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point, index) => (
            <tr key={index}>
              <td>{point.label}</td>
              <td>{point.display}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
