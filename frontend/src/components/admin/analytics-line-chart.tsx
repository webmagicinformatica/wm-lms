"use client";

import { useRef, useState } from "react";

type Point = { label: string; value: number };

/**
 * Single-series magnitude-over-time as an interactive line: crosshair +
 * tooltip on hover (per the dataviz skill -- line/area charts always ship
 * a hover layer, unlike the static bar charts elsewhere in admin/*).
 * The connecting line is SVG (viewBox 0-100 both axes); markers/crosshair/
 * tooltip are plain absolutely-positioned elements so they never distort
 * under the SVG's non-uniform scale.
 */
export function AnalyticsLineChart({
  data,
  valueSuffix = "",
}: {
  data: Point[];
  valueSuffix?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (data.length === 0) {
    return <p className="text-sm text-muted">No data yet.</p>;
  }

  const values = data.map((d) => d.value);
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;

  const points = data.map((d, i) => ({
    x: data.length === 1 ? 50 : (i / (data.length - 1)) * 100,
    y: 100 - ((d.value - min) / span) * 100,
    ...d,
  }));

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  function handleMove(event: React.MouseEvent<HTMLDivElement>) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const ratio = (event.clientX - rect.left) / rect.width;
    const index = Math.round(ratio * (points.length - 1));
    setHoverIndex(Math.min(Math.max(index, 0), points.length - 1));
  }

  const hovered = hoverIndex !== null ? points[hoverIndex] : null;

  return (
    <div>
      <div
        ref={containerRef}
        className="relative h-40 border-b border-border"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIndex(null)}
      >
        <svg
          className="absolute inset-0 h-full w-full overflow-visible"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d={pathD}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {points.map((p, i) => (
          <div
            key={p.label}
            className="absolute rounded-full bg-accent transition-transform"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: i === hoverIndex ? 10 : 6,
              height: i === hoverIndex ? 10 : 6,
              transform: "translate(-50%, -50%)",
            }}
          />
        ))}

        {hovered && (
          <>
            <div
              className="pointer-events-none absolute top-0 h-full w-px bg-border"
              style={{ left: `${hovered.x}%` }}
            />
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-surface px-2 py-1 text-xs whitespace-nowrap shadow-sm"
              style={{ left: `${hovered.x}%`, top: `${Math.max(hovered.y - 8, 0)}%` }}
            >
              <div className="font-medium text-foreground">
                {hovered.value}
                {valueSuffix}
              </div>
              <div className="text-muted">{hovered.label}</div>
            </div>
          </>
        )}
      </div>
      <div className="mt-1 flex gap-2">
        {data.map((d) => (
          <span key={d.label} className="flex-1 text-center text-xs text-muted">
            {d.label}
          </span>
        ))}
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-muted hover:text-foreground">View as table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="border-b border-border text-muted">
              <th className="py-1 font-medium">Period</th>
              <th className="py-1 font-medium">Value</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-b border-border last:border-0">
                <td className="py-1">{d.label}</td>
                <td className="py-1">
                  {d.value}
                  {valueSuffix}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
