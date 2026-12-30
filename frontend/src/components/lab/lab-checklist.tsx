"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { saveLabChecklistAction } from "@/app/courses/[slug]/labs/[labId]/actions";
import type { LabChecklist } from "@/lib/types";

/**
 * LU-02: the learner's ticks on a lab page (steps and clean-up items), shared by every tick box, the progress bar,
 * the step bar and the done box.
 *
 * Signed in: saved to the account (PUT /api/labs/{id}/checklist, the whole lists, debounced), starting from what the
 * lab content returned. Signed out (free preview labs): kept in this browser's localStorage.
 * Ticks are not progress: only "Mark lab done" counts toward the course.
 */

type Ctx = {
  steps: Set<string>;
  cleanup: Set<string>;
  stepKeys: string[];
  cleanupKeys: string[];
  completed: boolean;
  setCompleted: (done: boolean) => void;
  toggleStep: (key: string, on: boolean) => void;
  toggleCleanup: (key: string, on: boolean) => void;
  tickAllSteps: () => void;
  saveError: boolean;
};

const ChecklistContext = createContext<Ctx | null>(null);

export function useLabChecklist(): Ctx {
  const ctx = useContext(ChecklistContext);
  if (!ctx) throw new Error("useLabChecklist outside LabChecklistProvider");
  return ctx;
}

const EMPTY: LabChecklist = { steps: [], cleanup: [] };
const STORE_EVENT = "wm-lab-checklist";
const storageKey = (labId: string) => `lab-checklist:${labId}`;
// The newest ticks per lab in this tab (signed in), so going back to a lab shows them, not a cached first load.
const lastSeen = new Map<string, LabChecklist>();

// Parsed localStorage value, cached by its raw text so useSyncExternalStore gets a stable snapshot.
const parsedCache = new Map<string, LabChecklist>();
function readStored(labId: string): LabChecklist {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(storageKey(labId));
  } catch {
    return EMPTY;
  }
  if (!raw) return EMPTY;
  const hit = parsedCache.get(raw);
  if (hit) return hit;
  let value = EMPTY;
  try {
    const v = JSON.parse(raw) as Partial<LabChecklist>;
    value = {
      steps: Array.isArray(v.steps) ? v.steps.filter((s) => typeof s === "string") : [],
      cleanup: Array.isArray(v.cleanup) ? v.cleanup.filter((s) => typeof s === "string") : [],
    };
  } catch {
    /* ignore a broken value */
  }
  parsedCache.set(raw, value);
  return value;
}

function subscribe(cb: () => void) {
  window.addEventListener(STORE_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(STORE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function LabChecklistProvider({
  labId,
  courseId,
  signedIn,
  initial,
  initialCompleted,
  stepKeys,
  cleanupKeys,
  children,
}: {
  labId: string;
  courseId: string;
  signedIn: boolean;
  initial: LabChecklist | null;
  initialCompleted: boolean;
  stepKeys: string[];
  cleanupKeys: string[];
  children: React.ReactNode;
}) {
  // Signed out: the browser copy. Signed in: React state, saved to the account.
  const stored = useSyncExternalStore(
    subscribe,
    () => (signedIn ? EMPTY : readStored(labId)),
    () => EMPTY,
  );
  // Back/forward can replay the page's first server answer: start from the last ticks this tab saw, if any.
  const [server, setServer] = useState<LabChecklist>(() => lastSeen.get(labId) ?? initial ?? EMPTY);
  const value = signedIn ? server : stored;
  const [completed, setCompleted] = useState(initialCompleted);
  const [saveError, setSaveError] = useState(false);

  // The newest lists, read by every toggle so two quick changes never undo each other.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  const pending = useRef<LabChecklist | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    const run = async (): Promise<void> => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      const next = pending.current;
      pending.current = null;
      if (!next) return;
      try {
        await saveLabChecklistAction(labId, courseId, next);
        setSaveError(false);
      } catch {
        // Keep it for a retry, unless a newer change is already waiting.
        if (!pending.current) pending.current = next;
        setSaveError(true);
        timer.current = setTimeout(() => void run(), 5000);
      }
    };
    return run();
  }, [labId, courseId]);

  // Save what's left when the tab is hidden or closed, and when leaving the page.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    const onPageHide = () => void flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      void flush();
    };
  }, [flush]);

  const write = useCallback(
    (next: LabChecklist) => {
      latest.current = next;
      if (!signedIn) {
        try {
          window.localStorage.setItem(storageKey(labId), JSON.stringify(next));
        } catch {
          /* private mode: ticks last for this page only */
        }
        window.dispatchEvent(new Event(STORE_EVENT));
        return;
      }
      lastSeen.set(labId, next);
      setServer(next);
      pending.current = next;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 600);
    },
    [signedIn, labId, flush],
  );

  const ctx = useMemo<Ctx>(() => {
    // Keys no longer in the guide (a reworded step) are dropped on the next save.
    const keep = (v: LabChecklist) => ({
      steps: new Set(v.steps.filter((k) => stepKeys.includes(k))),
      cleanup: new Set(v.cleanup.filter((k) => cleanupKeys.includes(k))),
    });
    const { steps, cleanup } = keep(value);
    const save = (s: Set<string>, c: Set<string>) => write({ steps: [...s], cleanup: [...c] });
    const flip = (set: Set<string>, key: string, on: boolean) => {
      const out = new Set(set);
      if (on) out.add(key);
      else out.delete(key);
      return out;
    };
    return {
      steps,
      cleanup,
      stepKeys,
      cleanupKeys,
      completed,
      setCompleted,
      saveError,
      toggleStep: (key, on) => {
        const now = keep(latest.current);
        save(flip(now.steps, key, on), now.cleanup);
      },
      toggleCleanup: (key, on) => {
        const now = keep(latest.current);
        save(now.steps, flip(now.cleanup, key, on));
      },
      tickAllSteps: () => save(new Set(stepKeys), keep(latest.current).cleanup),
    };
  }, [value, stepKeys, cleanupKeys, completed, saveError, write]);

  return <ChecklistContext.Provider value={ctx}>{children}</ChecklistContext.Provider>;
}

/** The tick box on a step's header. */
export function StepTick({ stepKey, label }: { stepKey: string; label: string }) {
  const { steps, toggleStep } = useLabChecklist();
  const on = steps.has(stepKey);
  return (
    <label
      className={`group relative inline-flex min-h-11 shrink-0 cursor-pointer select-none items-center gap-2 rounded-[10px] border px-3 text-[13px] font-semibold transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent print:hidden ${
        on
          ? "border-success/40 bg-success/10 text-success"
          : "border-border bg-background text-muted hover:border-foreground/30 hover:text-foreground"
      }`}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={on}
        onChange={(e) => toggleStep(stepKey, e.target.checked)}
        aria-label={`Step done: ${label}`}
      />
      <CheckBox on={on} />
      <span aria-hidden="true">{on ? "Done" : "Mark done"}</span>
    </label>
  );
}

export function CheckBox({ on, className = "" }: { on: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 transition-colors ${
        on ? "border-success bg-success text-success-foreground" : "border-current/40 bg-transparent"
      } ${className}`}
    >
      {on && (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3.5">
          <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

/** "3 of 6 steps" with a bar; announced politely when it changes. */
export function LabProgressBar({ className = "" }: { className?: string }) {
  const { steps, stepKeys, completed, saveError } = useLabChecklist();
  const total = stepKeys.length;
  const done = completed ? total : steps.size;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-2 text-[13px]">
        <span className="font-semibold text-foreground" aria-live="polite">
          {completed ? "Lab done" : done === total ? "All steps ticked" : `${done} of ${total} steps done`}
        </span>
        <span className="tabular-nums text-muted">{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Steps done"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${done} of ${total} steps`}
        className="h-2 overflow-hidden rounded-full bg-foreground/10"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${completed || done === total ? "bg-success" : "bg-accent"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {saveError && (
        <p role="alert" className="text-[12px] font-medium text-danger print:hidden">
          Couldn&apos;t save your ticks. Check your connection; we&apos;ll keep trying.
        </p>
      )}
    </div>
  );
}

/**
 * The clean-up list as tick boxes (each item's HTML comes from the cleaned guide). The item's text sits outside the
 * box's label, so selecting a command to copy it doesn't tick the box; a plain click on the text still does.
 */
export function CleanupChecklist({
  items,
  ordered = false,
  start = 1,
}: {
  items: { key: string; html: string }[];
  ordered?: boolean;
  start?: number;
}) {
  const { cleanup, toggleCleanup } = useLabChecklist();
  const List = ordered ? "ol" : "ul";
  return (
    <List className="flex list-none flex-col gap-2 pl-0" aria-label="Clean-up checklist">
      {items.map((item, i) => {
        const on = cleanup.has(item.key);
        const textId = `lab-cleanup-${item.key}`;
        return (
          <li
            key={item.key}
            className={`relative flex items-start gap-2 rounded-[12px] border py-1.5 pr-3 pl-1.5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${
              on ? "border-success/35 bg-success/5" : "border-border bg-background hover:border-foreground/25"
            }`}
          >
            <label className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px]">
              <input
                type="checkbox"
                className="sr-only"
                checked={on}
                onChange={(e) => toggleCleanup(item.key, e.target.checked)}
                aria-labelledby={textId}
              />
              <CheckBox on={on} className={on ? "" : "text-muted"} />
            </label>
            {ordered && (
              <span aria-hidden="true" className="pt-[11px] text-[14px] font-semibold tabular-nums text-muted">
                {start + i}.
              </span>
            )}
            <div
              id={textId}
              onClick={(e) => {
                // Selecting text, clicking a link or a code block's Copy button: leave the tick alone.
                const target = e.target as HTMLElement;
                if (target.closest("a, button, pre, code")) return;
                if (window.getSelection()?.toString()) return;
                toggleCleanup(item.key, !on);
              }}
              className={`lab-cleanup-item min-w-0 flex-1 cursor-pointer py-2 text-[14px] leading-relaxed ${on ? "text-muted" : "text-foreground/90"} [&_code]:rounded [&_code]:bg-foreground/10 [&_code]:px-1 [&_code]:text-[13px] [&_p]:my-1 [&_pre]:my-2 [&_pre]:cursor-text [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-950 [&_pre]:p-3 [&_pre]:text-slate-100 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_strong]:text-foreground`}
              // Clean-up items are pieces of the lab guide, cleaned by the backend on every write (P10-01).
              dangerouslySetInnerHTML={{ __html: item.html }}
            />
          </li>
        );
      })}
    </List>
  );
}

/** How many clean-up items are still unticked. */
export function useCleanupLeft(): number {
  const { cleanup, cleanupKeys } = useLabChecklist();
  return cleanupKeys.filter((k) => !cleanup.has(k)).length;
}
