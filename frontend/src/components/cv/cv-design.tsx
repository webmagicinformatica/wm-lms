"use client";

import { useEffect, useRef, useState } from "react";

import { CvThumbnail } from "@/components/cv/cv-preview";
import { CheckCircleIcon, CloseIcon } from "@/components/ui/icons";
import { ACCENTS, THEMES, type CvData, type CvTheme } from "@/lib/cv";

const THUMB_MAX = 150;

/** A template thumbnail that shrinks to fit its card (two narrow columns on phones). */
function FitThumbnail({ cv, theme }: { cv: CvData; theme: CvTheme }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(THUMB_MAX);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setWidth(Math.max(80, Math.min(THUMB_MAX, Math.floor(el.clientWidth))));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="flex w-full min-w-0 justify-center">
      <div className="h-36 overflow-hidden rounded-t-md shadow-md ring-1 ring-black/5 transition group-hover:-translate-y-0.5 sm:h-44">
        <CvThumbnail cv={cv} theme={theme} width={width} />
      </div>
    </div>
  );
}

/** Accent colour swatches (radio group). */
export function AccentPicker({
  value,
  onChange,
  size = "md",
}: {
  value: string;
  onChange: (hex: string) => void;
  size?: "sm" | "md";
}) {
  const dot = size === "sm" ? "h-6 w-6" : "h-8 w-8";
  return (
    <div role="radiogroup" aria-label="Accent colour" className="flex items-center gap-1.5">
      {ACCENTS.map((a) => {
        const on = a.hex.toLowerCase() === value.toLowerCase();
        return (
          <button
            key={a.hex}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={a.name}
            title={a.name}
            onClick={() => onChange(a.hex)}
            className={`${dot} shrink-0 rounded-full ring-offset-2 ring-offset-surface transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground ${
              on ? "ring-2 ring-foreground" : "ring-1 ring-border hover:scale-110"
            }`}
            style={{ background: a.hex }}
          />
        );
      })}
    </div>
  );
}

/** Template gallery in a modal dialog, with live thumbnails of the learner's own CV. */
export function TemplateDialog({
  open,
  onClose,
  cv,
  theme,
  accent,
  onTheme,
  onAccent,
}: {
  open: boolean;
  onClose: () => void;
  cv: CvData;
  theme: CvTheme;
  accent: string;
  onTheme: (t: CvTheme) => void;
  onAccent: (hex: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="cv-templates-title"
      className="m-auto max-h-[min(92dvh,56rem)] w-[min(100vw-1.5rem,58rem)] overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="flex max-h-[min(92dvh,56rem)] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 id="cv-templates-title" className="text-lg font-semibold">Choose a template</h2>
              <p className="text-sm text-muted">All templates are single-flow text that applicant tracking systems read cleanly.</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-muted hover:bg-background hover:text-foreground">
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3">
            <span className="text-sm font-medium">Accent colour</span>
            <AccentPicker value={accent} onChange={onAccent} />
          </div>
          <div className="min-h-0 overflow-y-auto p-4 sm:p-5">
            <div role="radiogroup" aria-label="Template" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {THEMES.map((t) => {
                const on = t.id === theme;
                const sample = { ...cv, style: { accent } };
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => onTheme(t.id)}
                    className={`group flex flex-col overflow-hidden rounded-xl border text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground ${
                      on ? "border-accent ring-2 ring-accent" : "border-border hover:border-accent/60"
                    }`}
                  >
                    <div className="relative flex justify-center overflow-hidden bg-background/60 px-2.5 pt-3 sm:px-3">
                      <FitThumbnail cv={sample} theme={t.id} />
                      {on && (
                        <span className="absolute right-2 top-2 rounded-full bg-accent p-0.5 text-accent-foreground">
                          <CheckCircleIcon className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                    <div className="border-t border-border px-3 py-2.5">
                      <span className="block text-sm font-semibold">{t.name}</span>
                      <span className="block text-xs text-muted">{t.note}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end border-t border-border px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
