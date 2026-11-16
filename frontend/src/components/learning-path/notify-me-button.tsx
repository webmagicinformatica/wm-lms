"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";

import { joinWaitlistAction, WaitlistState } from "@/app/courses/[slug]/waitlist-actions";
import { SUCCESS_TEXT } from "@/components/learning-path/path-helpers";

const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent";

/**
 * Roadmap "Notify me" for a coming-soon course, posting to the existing
 * course waitlist (POST /api/catalog/courses/{slug}/waitlist). Logged-in
 * learners join in one click; visitors get a small name + email form, same
 * fields the course page's NotifyMeForm asks for.
 */
export function NotifyMeButton({
  slug,
  courseTitle,
  loggedIn,
  compact = false,
  fullWidth = false,
  label = "Notify me",
  doneLabel = "We'll email you",
}: {
  slug: string;
  courseTitle: string;
  loggedIn: boolean;
  compact?: boolean;
  /** Phone cards: the button spans the card. */
  fullWidth?: boolean;
  label?: string;
  doneLabel?: string;
}) {
  const [state, formAction, pending] = useActionState<WaitlistState, FormData>(
    joinWaitlistAction.bind(null, slug),
    { status: "idle" },
  );
  const [formOpen, setFormOpen] = useState(false);
  const formId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const done = state.status === "joined" || state.status === "already";

  useEffect(() => {
    if (!formOpen) return;
    function onDown(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setFormOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFormOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [formOpen]);

  const size = compact ? "min-h-9 px-3 text-[13px]" : "min-h-10 px-[18px] text-sm";
  const base = `inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border font-semibold transition-colors ${size} ${fullWidth ? "w-full" : ""}`;

  if (done) {
    return (
      <span
        role="status"
        className={`${base} border-green-600/40 dark:border-[#86efac]/40 ${SUCCESS_TEXT}`}
        title={state.status === "already" ? "You're already on the list for this course." : undefined}
      >
        {doneLabel}
      </span>
    );
  }

  const button = (
    <button
      type={loggedIn ? "submit" : "button"}
      disabled={pending}
      aria-expanded={loggedIn ? undefined : formOpen}
      aria-controls={loggedIn ? undefined : formId}
      aria-label={`Notify me when ${courseTitle} launches`}
      onClick={loggedIn ? undefined : () => setFormOpen((v) => !v)}
      className={`${base} border-border bg-transparent text-foreground hover:border-slate-400 dark:hover:border-[#3a4766] disabled:opacity-60`}
    >
      {pending ? "Saving…" : label}
    </button>
  );

  if (loggedIn) {
    return (
      <form action={formAction} className={`flex shrink-0 flex-col gap-1 ${fullWidth ? "w-full" : "items-end"}`}>
        {button}
        {state.status === "error" && <span className="text-xs text-danger">{state.message}</span>}
      </form>
    );
  }

  return (
    <div ref={wrapperRef} className={`relative shrink-0 ${fullWidth ? "w-full" : ""}`}>
      {button}
      {formOpen && (
        <form
          id={formId}
          action={formAction}
          className="absolute right-0 top-full z-20 mt-2 flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-[14px] border border-border bg-surface p-3 shadow-xl"
        >
          <p className="text-xs text-muted">We&apos;ll email you the day this course goes live.</p>
          <input name="name" required placeholder="Your name" autoComplete="name" aria-label="Your name" className={inputClass} />
          <input
            name="email"
            type="email"
            required
            placeholder="Email"
            autoComplete="email"
            aria-label="Email"
            className={inputClass}
          />
          <button
            type="submit"
            disabled={pending}
            className="rounded-[10px] bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
          >
            {pending ? "Saving…" : "Notify me"}
          </button>
          {state.status === "error" && <span className="text-xs text-danger">{state.message}</span>}
        </form>
      )}
    </div>
  );
}
