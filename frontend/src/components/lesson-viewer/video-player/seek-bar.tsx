"use client";

import { useRef, useState } from "react";

import { type Chapter, chapterAt, formatTime, spokenTime } from "./vtt";

type Props = {
  current: number;
  duration: number;
  buffered: [number, number][];
  chapters: Chapter[];
  /** Live position while dragging (the video seeks as you go). */
  onSeek: (t: number) => void;
  onScrubbing: (scrubbing: boolean) => void;
};

/**
 * The player's seek bar: played and buffered ranges, chapter marks, a
 * hover/drag tooltip with the time and chapter, and full keyboard support
 * as an ARIA slider (← → 5 s, PageUp/PageDown 10 s, Home/End).
 */
export function SeekBar({ current, duration, buffered, chapters, onSeek, onScrubbing }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ x: number; t: number; w: number } | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const known = duration > 0 && Number.isFinite(duration);
  const shown = drag ?? current;
  const pct = (t: number) => (known ? Math.min(100, Math.max(0, (t / duration) * 100)) : 0);

  function at(clientX: number) {
    const r = track.current?.getBoundingClientRect();
    if (!r || !known) return null;
    const x = Math.min(r.width, Math.max(0, clientX - r.left));
    return { x, t: (x / r.width) * duration, width: r.width };
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!known || (e.pointerType === "mouse" && e.button !== 0)) return;
    const p = at(e.clientX);
    if (!p) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.stopPropagation();
    setDrag(p.t);
    setHover({ x: p.x, t: p.t, w: p.width });
    onScrubbing(true);
    onSeek(p.t);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const p = at(e.clientX);
    if (!p) return;
    setHover({ x: p.x, t: p.t, w: p.width });
    if (drag !== null) {
      setDrag(p.t);
      onSeek(p.t);
    }
  }

  function endDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (drag === null) return;
    e.stopPropagation();
    setDrag(null);
    onScrubbing(false);
    if (e.pointerType !== "mouse") setHover(null);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!known) return;
    const step: Record<string, number> = { PageUp: 10, PageDown: -10 };
    let t: number | null = null;
    if (e.key in step) t = current + step[e.key];
    else if (e.key === "Home") t = 0;
    else if (e.key === "End") t = Math.max(0, duration - 0.5);
    if (t === null) return; // arrows are handled by the player's shortcuts
    e.preventDefault();
    e.stopPropagation();
    onSeek(Math.min(duration, Math.max(0, t)));
  }

  const hoverChapter = hover ? chapterAt(chapters, hover.t) : null;
  const nowChapter = chapterAt(chapters, shown);
  // Keep the tooltip inside the player.
  const tipLeft = hover ? Math.min(Math.max(hover.x, 56), Math.max(56, hover.w - 56)) : 0;

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={known ? Math.floor(duration) : 0}
      aria-valuenow={Math.floor(shown)}
      aria-valuetext={`${spokenTime(shown)} of ${spokenTime(duration)}${nowChapter ? `, chapter: ${nowChapter.title}` : ""}`}
      className="group/seek relative flex h-6 w-full cursor-pointer touch-none items-center outline-none select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => drag === null && setHover(null)}
      onKeyDown={onKeyDown}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Track */}
      <div
        className={`relative h-1 w-full overflow-hidden rounded-full bg-white/25 transition-[height] duration-150 group-hover/seek:h-1.5 group-focus-visible/seek:h-1.5 motion-reduce:transition-none ${drag !== null ? "h-1.5" : ""}`}
      >
        {buffered.map(([s, e], i) => (
          <div
            key={i}
            className="absolute inset-y-0 bg-white/40"
            style={{ left: `${pct(s)}%`, width: `${Math.max(0, pct(e) - pct(s))}%` }}
          />
        ))}
        {hover && drag === null && (
          <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: `${pct(hover.t)}%` }} />
        )}
        <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: `${pct(shown)}%` }} />
        {/* Chapter marks: a small gap in the bar at each chapter start. */}
        {known &&
          chapters
            .filter((c) => c.start > 0.5 && c.start < duration - 0.5)
            .map((c, i) => (
              <div
                key={`${i}-${c.start}`}
                data-chapter-tick=""
                className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-black/70"
                style={{ left: `${pct(c.start)}%` }}
              />
            ))}
      </div>

      {/* Thumb */}
      <div
        className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-[0_0_0_3px_rgba(0,0,0,0.25)] transition-transform duration-150 motion-reduce:transition-none ${
          drag !== null ? "scale-110" : "scale-0 group-hover/seek:scale-100 group-focus-visible/seek:scale-100 [@media(hover:none)]:scale-100"
        }`}
        style={{ left: `${pct(shown)}%` }}
      />

      {/* Keyboard focus ring around the whole bar */}
      <div className="pointer-events-none absolute -inset-x-1 inset-y-0.5 rounded-md ring-accent group-focus-visible/seek:ring-2" />

      {/* Hover / drag tooltip */}
      {hover && known && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full mb-2 flex max-w-[14rem] -translate-x-1/2 flex-col items-center rounded-lg bg-black/85 px-2.5 py-1 text-center text-white shadow-lg ring-1 ring-white/10 backdrop-blur-sm"
          style={{ left: tipLeft }}
        >
          {hoverChapter && (
            <span className="max-w-full truncate text-[11px] font-medium text-white/80">{hoverChapter.title}</span>
          )}
          <span className="text-xs font-semibold tabular-nums">{formatTime(hover.t)}</span>
        </div>
      )}
    </div>
  );
}
