"use client";

import { memo, useEffect, useRef, useState } from "react";

import { CvDocument, PRINT_MARGINS } from "@/components/cv/cv-document";
import type { CvData, CvTheme } from "@/lib/cv";

const MM = 96 / 25.4;
const PAGE_W = 210 * MM; // A4 width in CSS px
const PAGE_H = 297 * MM;
/** Printable height of page 1 and of every later page (see PRINT_MARGINS). */
const FIRST = (297 - PRINT_MARGINS.bottom) * MM;
const NEXT = (297 - PRINT_MARGINS.top - PRINT_MARGINS.bottom) * MM;

function pagesFor(height: number) {
  if (height <= FIRST + 1) return 1;
  return 1 + Math.ceil((height - FIRST - 1) / NEXT);
}

/**
 * The live A4 preview: scales the paper to the column width (never above
 * 100%) and shows where printing will start each new page.
 */
export function CvPreview({ cv, theme }: { cv: CvData; theme: CvTheme }) {
  const box = useRef<HTMLDivElement>(null);
  const doc = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [height, setHeight] = useState(PAGE_H);

  useEffect(() => {
    const el = box.current;
    const d = doc.current;
    if (!el || !d) return;
    const ro = new ResizeObserver(() => {
      setScale(Math.min(1, el.clientWidth / PAGE_W));
      setHeight(d.offsetHeight);
    });
    ro.observe(el);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);

  const pages = pagesFor(height);
  const breaks = Array.from({ length: pages - 1 }, (_, i) => FIRST + i * NEXT);
  // Show whole pages: page 1, or every printed page down to the end of the last one.
  const paperH = pages === 1 ? PAGE_H : FIRST + (pages - 1) * NEXT + PRINT_MARGINS.bottom * MM;

  return (
    <div ref={box} className="w-full">
      <div
        className="relative mx-auto overflow-hidden rounded-md bg-white shadow-[0_1px_2px_rgba(0,0,0,.08),0_12px_32px_-12px_rgba(15,23,42,.35)] ring-1 ring-black/5"
        style={{ width: PAGE_W * scale, height: paperH * scale, visibility: scale ? "visible" : "hidden" }}
      >
        <div ref={doc} className="absolute left-0 top-0 origin-top-left" style={{ width: PAGE_W, transform: `scale(${scale})` }}>
          {/* Content height only (the white box below fills page 1), so a short CV reads as 1 page. */}
          <CvDocument cv={cv} theme={theme} />
          {breaks.map((y, i) => (
            <div key={y} aria-hidden className="pointer-events-none absolute inset-x-0" style={{ top: y }}>
              <div className="border-t-2 border-dashed border-sky-400/70" />
              <span className="absolute right-3 top-1 rounded bg-sky-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                Page {i + 2}
              </span>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted" aria-live="polite">
        {pages === 1 ? "1 page" : `${pages} pages`} · A4{pages > 2 ? " · aim for 2 pages: trim older roles or long bullets" : ""}
      </p>
    </div>
  );
}

/** A small, fixed-size live thumbnail of the first page (template picker). */
export const CvThumbnail = memo(function CvThumbnail({ cv, theme, width = 150 }: { cv: CvData; theme: CvTheme; width?: number }) {
  const scale = width / PAGE_W;
  return (
    <div aria-hidden className="relative overflow-hidden bg-white" style={{ width, height: PAGE_H * scale }}>
      <div className="pointer-events-none absolute left-0 top-0 origin-top-left" style={{ width: PAGE_W, transform: `scale(${scale})` }}>
        <CvDocument cv={cv} theme={theme} />
      </div>
    </div>
  );
});
