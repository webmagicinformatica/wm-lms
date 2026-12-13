"use client";

import { useEffect, useState } from "react";

const MOVE_EVERY_MS = 20_000;

/**
 * The signed-in learner's email over the video, faint and moving to a new
 * spot every ~20 s, so a screen recording carries who shared it. It is a
 * deterrent, not DRM. It sits inside the fullscreen wrapper, so it shows in
 * fullscreen too. With reduced motion it jumps instead of gliding.
 */
export function Watermark({ text }: { text: string }) {
  // Fixed first spot (server and client render the same), random after.
  const [pos, setPos] = useState({ left: 6, top: 10 });

  useEffect(() => {
    const id = window.setInterval(() => {
      setPos((p) => {
        // Pick a spot away from the last one so the move is noticeable.
        for (let i = 0; i < 8; i++) {
          const next = { left: 4 + Math.random() * 56, top: 6 + Math.random() * 66 };
          if (Math.abs(next.left - p.left) + Math.abs(next.top - p.top) > 25) return next;
        }
        return { left: p.left > 30 ? 6 : 52, top: p.top > 40 ? 10 : 64 };
      });
    }, MOVE_EVERY_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-hidden="true"
      data-watermark=""
      className="pointer-events-none absolute z-[5] max-w-[90%] truncate text-[clamp(10px,1.9cqw,16px)] font-semibold tracking-wide text-white opacity-[0.16] [text-shadow:0_1px_2px_rgba(0,0,0,0.9)] transition-[left,top] duration-[2000ms] ease-in-out select-none motion-reduce:transition-none"
      style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
    >
      {text}
    </div>
  );
}
