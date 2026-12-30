"use client";

import { useEffect, useRef, useState } from "react";

import { CheckBox, LabProgressBar, useLabChecklist } from "@/components/lab/lab-checklist";
import { ChevronDownIcon, ChevronUpIcon, ListChecksIcon } from "@/components/ui/icons";

export type NavStep = { key: string; anchor: string; number: number; label: string };
export type NavExtra = { anchor: string; label: string };

/** The step the reader is on: the last step whose top has passed the upper third of the screen. */
function useCurrentStep(steps: NavStep[]): number {
  // -1: still above the first step (reading the summary).
  const [current, setCurrent] = useState(-1);
  useEffect(() => {
    const els = steps.map((s) => document.getElementById(s.anchor)).filter((e): e is HTMLElement => Boolean(e));
    if (els.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      let idx = -1;
      els.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) idx = i;
      });
      setCurrent(idx);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [steps]);
  return current;
}

function jump(anchor: string) {
  const el = document.getElementById(anchor);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  // Move focus to the section so keyboard and screen-reader users land there too.
  const heading = el.querySelector<HTMLElement>("h2, h3, summary") ?? el;
  // A <summary> can take focus already; a heading gets a temporary tabindex, removed once focus moves on.
  if (heading.tabIndex < 0 && !heading.hasAttribute("tabindex")) {
    heading.setAttribute("tabindex", "-1");
    heading.addEventListener("blur", () => heading.removeAttribute("tabindex"), { once: true });
  }
  heading.focus({ preventScroll: true });
  history.replaceState(null, "", `#${anchor}`);
}

function StepLinks({ steps, extras, current, onPick }: { steps: NavStep[]; extras: NavExtra[]; current: number; onPick?: () => void }) {
  const { steps: ticked, completed } = useLabChecklist();
  return (
    <ol className="flex flex-col gap-0.5">
      {steps.map((s, i) => {
        const on = completed || ticked.has(s.key);
        return (
          <li key={s.key}>
            <a
              href={`#${s.anchor}`}
              onClick={(e) => {
                e.preventDefault();
                jump(s.anchor);
                onPick?.();
              }}
              aria-current={i === current ? "step" : undefined}
              className={`flex min-h-10 items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-[13px] leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                i === current ? "bg-accent/12 font-semibold text-foreground" : "text-foreground/80 hover:bg-foreground/5"
              }`}
            >
              {on ? (
                <CheckBox on className="h-[18px] w-[18px]" />
              ) : (
                <span
                  aria-hidden="true"
                  className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border text-[10px] font-bold tabular-nums ${
                    i === current ? "border-accent bg-accent text-accent-foreground" : "border-border text-muted"
                  }`}
                >
                  {s.number}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="sr-only">{on ? "Done: " : ""}Step {s.number}: </span>
                {s.label}
              </span>
            </a>
          </li>
        );
      })}
      {extras.map((x) => (
        <li key={x.anchor}>
          <a
            href={`#${x.anchor}`}
            onClick={(e) => {
              e.preventDefault();
              jump(x.anchor);
              onPick?.();
            }}
            className="flex min-h-10 items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-[13px] text-muted transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
          >
            <span aria-hidden="true" className="flex h-[18px] w-[18px] shrink-0 items-center justify-center text-muted">
              •
            </span>
            {x.label}
          </a>
        </li>
      ))}
    </ol>
  );
}

/** Wide screens: the step list sticks beside the guide. */
export function LabStepRail({ steps, extras }: { steps: NavStep[]; extras: NavExtra[] }) {
  const current = useCurrentStep(steps);
  return (
    <nav aria-label="Lab steps" className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] w-60 shrink-0 flex-col gap-3 overflow-y-auto overscroll-contain rounded-[14px] border border-border bg-surface p-3 xl:flex print:hidden">
      <LabProgressBar className="px-1 pt-1" />
      <StepLinks steps={steps} extras={extras} current={current} />
    </nav>
  );
}

/** Phones and tablets: a bar stuck to the bottom with the current step, progress and next step; it opens the list. */
export function LabStepBar({ steps, extras }: { steps: NavStep[]; extras: NavExtra[] }) {
  const current = useCurrentStep(steps);
  const [open, setOpen] = useState(false);
  const { steps: ticked, completed } = useLabChecklist();
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const done = completed ? steps.length : steps.filter((s) => ticked.has(s.key)).length;
  const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;
  const step = steps[Math.max(current, 0)];
  const next = steps[current + 1];
  const before = current < 0;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !toggle.current?.contains(t)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    panel.current?.querySelector<HTMLElement>("a")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  if (!step) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 xl:hidden print:hidden">
      {open && (
        <div
          ref={panel}
          id="lab-step-panel"
          className="mx-3 mb-2 max-h-[60dvh] overflow-y-auto overscroll-contain rounded-[16px] border border-border bg-surface p-2 shadow-2xl shadow-black/25"
        >
          <p className="px-2.5 pb-1 pt-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Steps</p>
          <StepLinks steps={steps} extras={extras} current={current} onPick={() => setOpen(false)} />
        </div>
      )}
      <nav
        aria-label="Lab steps"
        className="border-t border-border bg-background/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-6px_20px_-12px_rgba(0,0,0,0.35)] backdrop-blur"
      >
        <div className="mb-2 h-1 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
          <div className={`h-full rounded-full transition-[width] duration-500 ${pct === 100 ? "bg-success" : "bg-accent"}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center gap-2">
          <button
            ref={toggle}
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="lab-step-panel"
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[10px] border border-border bg-surface px-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <ListChecksIcon className="h-4 w-4 shrink-0 text-muted" />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
                {before ? `${steps.length} steps · ${done} done` : `Step ${step.number} of ${steps.length} · ${done} done`}
              </span>
              <span className="block truncate text-[13px] font-semibold text-foreground">{step.label}</span>
            </span>
            {open ? <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted" /> : <ChevronUpIcon className="h-4 w-4 shrink-0 text-muted" />}
          </button>
          {next && (
            <button
              type="button"
              onClick={() => jump(next.anchor)}
              className="inline-flex min-h-11 shrink-0 items-center rounded-[10px] bg-accent px-3.5 text-[13px] font-semibold text-accent-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            >
              {before ? "Start" : "Next step"}
              <span className="sr-only">: {next.label}</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}
