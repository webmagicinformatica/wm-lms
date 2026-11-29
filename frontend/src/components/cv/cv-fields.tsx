"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { improveTextAction } from "@/app/student/cv/actions";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  PlusIcon,
  SparkleIcon,
  TrashIcon,
} from "@/components/ui/icons";

/* Shared editor controls for the CV builder. */

export const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  className = "",
  autoFocus,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  className?: string;
  autoFocus?: boolean;
  autoComplete?: string;
}) {
  const id = useId();
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-xs font-medium text-muted">{label}</label>
      <input
        id={id}
        type={type}
        className={inputCls}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  placeholder,
  action,
  hint,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  action?: ReactNode;
  hint?: ReactNode;
  rows?: number;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-muted">{label}</label>
        {action}
      </div>
      <textarea
        id={id}
        rows={rows}
        className={`${inputCls} field-sizing-content min-h-20 resize-y leading-relaxed`}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </div>
  );
}

/** Per-field AI rewrite (POST /api/cv/improve). */
export function ImproveButton({ text, kind, onDone }: { text: string; kind: string; onDone: (t: string) => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const tooShort = text.trim().length < 3;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {error && <span className="text-xs text-danger" role="alert">{error}</span>}
      <button
        type="button"
        disabled={pending || tooShort}
        title={tooShort ? "Write a few words first" : "Rewrite with AI (keeps your facts)"}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await improveTextAction(text, kind);
            if (r.ok) onDone(r.data);
            else setError(r.error);
          })
        }
        className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent transition hover:bg-accent/15 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <SparkleIcon className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""}`} />
        {pending ? "Improving…" : "Improve"}
      </button>
    </span>
  );
}

/** Small square icon button (move, remove). */
export function IconBtn({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-background disabled:pointer-events-none disabled:opacity-30 ${
        danger ? "hover:text-danger" : "hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

/** Bullets edited as a list: Enter adds the next point, Backspace on an empty point removes it. */
export function BulletsEditor({ bullets, onChange, label }: { bullets: string[]; onChange: (b: string[]) => void; label: string }) {
  const list = bullets.length ? bullets : [""];
  const refs = useRef<(HTMLTextAreaElement | null)[]>([]);
  // Focus the new/previous point in the same commit, so keys typed right after Enter land there.
  const pendingFocus = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    refs.current[pendingFocus.current]?.focus();
    pendingFocus.current = null;
  });
  const focus = (i: number) => {
    pendingFocus.current = i;
  };
  const set = (i: number, v: string) => onChange(list.map((b, j) => (j === i ? v : b)));
  const insert = (i: number) => {
    onChange([...list.slice(0, i + 1), "", ...list.slice(i + 1)]);
    focus(i + 1);
  };
  const remove = (i: number) => {
    onChange(list.length === 1 ? [""] : list.filter((_, j) => j !== i));
    focus(Math.max(0, i - 1));
  };
  return (
    <ul aria-label={label} className="flex flex-col gap-1.5">
      {list.map((b, i) => (
        <li key={i} className="group flex items-start gap-2">
          <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" />
          <textarea
            ref={(el) => {
              refs.current[i] = el;
            }}
            aria-label={`${label}, point ${i + 1}`}
            rows={1}
            value={b}
            placeholder={i === 0 ? "Led the move to Kubernetes, cutting deploy time by 60%" : "Another achievement"}
            className={`${inputCls} field-sizing-content min-h-9 resize-none py-1.5 leading-relaxed`}
            onChange={(e) => {
              const lines = e.target.value.split("\n");
              // Pasting several lines makes several points.
              if (lines.length > 1) {
                const clean = lines.map((l) => l.replace(/^\s*[-•*▪●]\s*/, ""));
                onChange([...list.slice(0, i), ...clean, ...list.slice(i + 1)]);
              } else set(i, e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                insert(i);
              } else if (e.key === "Backspace" && !b && list.length > 1) {
                e.preventDefault();
                remove(i);
              }
            }}
          />
          <IconBtn label={`Remove point ${i + 1}`} danger onClick={() => remove(i)}>
            <CloseIcon className="h-4 w-4" />
          </IconBtn>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={() => insert(list.length - 1)}
          className="ml-3.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-accent hover:bg-accent/10"
        >
          <PlusIcon className="h-3.5 w-3.5" /> Add point
        </button>
      </li>
    </ul>
  );
}

/** Skills as removable chips with a type-and-Enter input (commas and pastes split). */
export function SkillsEditor({
  skills,
  onChange,
  suggestions,
}: {
  skills: string[];
  onChange: (s: string[]) => void;
  suggestions: string[];
}) {
  const [draft, setDraft] = useState("");
  const id = useId();
  const have = new Set(skills.map((s) => s.toLowerCase()));
  const add = (raw: string) => {
    const next = [...skills];
    for (const part of raw.split(/[,\n;]/)) {
      const s = part.trim().slice(0, 60);
      if (s && !next.some((x) => x.toLowerCase() === s.toLowerCase())) next.push(s);
    }
    if (next.length !== skills.length) onChange(next);
    setDraft("");
  };
  const missing = suggestions.filter((s) => !have.has(s.toLowerCase()));
  return (
    <div className="flex flex-col gap-3">
      {skills.length > 0 && (
        <ul aria-label="Your skills" className="flex flex-wrap gap-1.5">
          {skills.map((s, i) => (
            <li key={`${s}-${i}`} className="inline-flex items-center gap-1 rounded-full border border-border bg-background py-1 pl-3 pr-1 text-sm">
              {s}
              <button
                type="button"
                aria-label={`Remove ${s}`}
                onClick={() => onChange(skills.filter((_, j) => j !== i))}
                className="rounded-full p-0.5 text-muted hover:bg-surface hover:text-danger"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">Add a skill</label>
        <input
          id={id}
          className={inputCls}
          value={draft}
          placeholder="Type a skill and press Enter, e.g. Terraform"
          onChange={(e) => (/[,\n;]/.test(e.target.value) ? add(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !e.repeat && !draft && skills.length) {
              // Not on auto-repeat: holding Backspace to clear the input must not eat saved skills.
              onChange(skills.slice(0, -1));
            }
          }}
          onBlur={() => draft.trim() && add(draft)}
        />
        <button
          type="button"
          onClick={() => add(draft)}
          disabled={!draft.trim()}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-background px-3 text-sm font-medium hover:border-accent disabled:opacity-50"
        >
          <PlusIcon className="h-4 w-4" /> Add
        </button>
      </div>
      {missing.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-xl bg-emerald-500/5 p-3 ring-1 ring-emerald-500/20">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Verified on WebMagic: tap to add</p>
          <div className="flex flex-wrap gap-1.5">
            {missing.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChange([...skills, s])}
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-emerald-500/50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400"
              >
                <PlusIcon className="h-3 w-3" /> {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function EntryBody<T>({
  item,
  id,
  isNew,
  render,
  onPatch,
}: {
  item: T;
  id: string;
  isNew: boolean;
  render: (item: T, update: (patch: Partial<T>) => void, isNew: boolean) => ReactNode;
  onPatch: (id: string, patch: Partial<T>) => void;
}) {
  return <>{render(item, (patch) => onPatch(id, patch), isNew)}</>;
}

/**
 * A list of entries (jobs, schools, ...) shown as collapsible rows with
 * move up/down and remove. Stable client-side ids keep each row's open state
 * when entries are reordered.
 */
export function EntryList<T>({
  items,
  onChange,
  blank,
  addLabel,
  noun,
  summary,
  render,
  empty,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  blank: () => T;
  addLabel: string;
  noun: string;
  summary: (item: T) => { title: string; sub: string };
  render: (item: T, update: (patch: Partial<T>) => void, isNew: boolean) => ReactNode;
  empty: string;
}) {
  // Ids are deterministic (useId prefix + position/generation) so server and client HTML match.
  const uid = useId();
  const [gen, setGen] = useState(0);
  const [ids, setIds] = useState<string[]>(() => items.map((_, i) => `${uid}-0-${i}`));
  const [open, setOpen] = useState<Set<string>>(() => new Set(items.length === 1 ? [ids[0]] : []));
  const [fresh, setFresh] = useState<string | null>(null);
  const added = useRef(0);
  // Latest list for patches that land late (AI Improve resolves seconds after the click).
  const latest = useRef({ items, ids, onChange });
  useEffect(() => {
    latest.current = { items, ids, onChange };
  });
  // Content replaced from outside (upload, tailored version): new ids.
  if (ids.length !== items.length) {
    setIds(items.map((_, i) => `${uid}-${gen + 1}-${i}`));
    setGen(gen + 1);
    return null;
  }

  /** Patch one entry by its stable id against the latest list; dropped if the entry is gone. */
  const updateEntry = (id: string, patch: Partial<T>) => {
    const cur = latest.current;
    const at = cur.ids.indexOf(id);
    if (at === -1 || cur.items.length !== cur.ids.length) return;
    const next = cur.items.map((x, j) => (j === at ? { ...x, ...patch } : x));
    latest.current = { ...cur, items: next };
    cur.onChange(next);
  };

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    const nextIds = [...ids];
    [nextIds[i], nextIds[j]] = [nextIds[j], nextIds[i]];
    setIds(nextIds);
    onChange(next);
  };
  const remove = (i: number) => {
    setIds(ids.filter((_, j) => j !== i));
    onChange(items.filter((_, j) => j !== i));
  };
  const add = () => {
    const id = `${uid}-n${++added.current}`;
    setIds([...ids, id]);
    setOpen((s) => new Set(s).add(id));
    setFresh(id);
    onChange([...items, blank()]);
  };

  return (
    <div className="flex flex-col gap-2">
      {items.length === 0 && <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted">{empty}</p>}
      {items.map((item, i) => {
        const id = ids[i];
        const isOpen = open.has(id);
        const { title, sub } = summary(item);
        return (
          <div key={id} className={`rounded-xl border bg-background/40 transition-colors ${isOpen ? "border-accent/40" : "border-border"}`}>
            <div className="flex items-center gap-1 py-1 pl-1 pr-1.5">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${id}-body`}
                onClick={() => toggle(id)}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-background"
              >
                <ChevronDownIcon className={`h-4 w-4 shrink-0 text-muted transition-transform ${isOpen ? "" : "-rotate-90"}`} />
                <span className="min-w-0">
                  <span className={`block truncate text-sm font-semibold ${title ? "" : "text-muted"}`}>{title || `New ${noun}`}</span>
                  {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
                </span>
              </button>
              <IconBtn label={`Move ${noun} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                <ChevronUpIcon className="h-4 w-4" />
              </IconBtn>
              <IconBtn label={`Move ${noun} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                <ChevronDownIcon className="h-4 w-4" />
              </IconBtn>
              <IconBtn label={`Remove ${noun}`} danger onClick={() => remove(i)}>
                <TrashIcon className="h-4 w-4" />
              </IconBtn>
            </div>
            {isOpen && (
              <div id={`${id}-body`} className="border-t border-border px-3 pb-4 pt-3 sm:px-4">
                <EntryBody item={item} id={id} isNew={fresh === id} render={render} onPatch={updateEntry} />
              </div>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={add}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border px-3 py-2.5 text-sm font-medium text-muted transition hover:border-accent hover:text-accent"
      >
        <PlusIcon className="h-4 w-4" /> {addLabel}
      </button>
    </div>
  );
}
