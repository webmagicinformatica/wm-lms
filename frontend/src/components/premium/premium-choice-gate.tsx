"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { CheckCircleIcon, SparkleIcon } from "@/components/ui/icons";

export type PremiumOffer = {
  /** "₹499" */
  monthly: string;
  /** "₹2,999" */
  yearly: string;
  /** Published courses Premium opens. */
  courseCount: number;
  /** This course's one-time price, "₹1,499". */
  coursePrice: string;
  courseTitle: string;
  /** /premium?from=… */
  href: string;
};

const PERKS = [
  "Every certification mock test, with an AI tutor",
  "Jobs matched to your skills, with an eligibility check",
  "CV builder, ATS check and AI cover letters",
  "AI mock interviews for the role you want",
];

/**
 * Phase 9a: before a learner buys one course (Buy or Add to cart), show what
 * Premium gives for about the same money. Wraps the real buttons and catches
 * their first click; "Buy just this course" lets that same click through, so
 * the checkout code is untouched. Once a learner chooses to buy, the dialog
 * isn't shown again on this page.
 */
export function PremiumChoiceGate({ offer, children }: { offer: PremiumOffer; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  // Shared by every gate for this course (sidebar and phone bar) for the
  // rest of the visit, so "Buy just this course" is asked only once.
  const chosenKey = `wm-buy-chosen:${offer.courseTitle}`;
  const allowed = useRef(false);
  const target = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  function chosen(): boolean {
    if (allowed.current) return true;
    try {
      return sessionStorage.getItem(chosenKey) === "1";
    } catch {
      return false;
    }
  }

  function onClickCapture(e: React.MouseEvent<HTMLDivElement>) {
    if (chosen() || dialogRef.current?.contains(e.target as Node)) return;
    const button = (e.target as HTMLElement).closest("button");
    // Buttons that aren't a purchase ("view cart") opt out.
    if (!button || button.disabled || button.hasAttribute("data-no-premium-gate")) return;
    e.preventDefault();
    e.stopPropagation();
    target.current = button;
    setOpen(true);
  }

  function buyAnyway() {
    allowed.current = true;
    try {
      sessionStorage.setItem(chosenKey, "1");
    } catch {
      // Private mode: this gate still remembers the choice.
    }
    setOpen(false);
    const button = target.current;
    // Let the dialog close first, then replay the click on the real button.
    requestAnimationFrame(() => button?.click());
  }

  const count = offer.courseCount > 1 ? `all ${offer.courseCount} courses` : "every course";
  return (
    <div onClickCapture={onClickCapture} className="flex flex-col gap-2">
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        onClose={() => setOpen(false)}
        // A click on the backdrop lands on the <dialog> itself: close.
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-surface p-0 text-left text-foreground shadow-2xl backdrop:bg-black/60"
      >
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                <SparkleIcon className="h-4 w-4" /> Before you buy
              </p>
              <h2 id={`${id}-title`} className="mt-1 text-lg font-bold leading-snug sm:text-xl">
                Get {count} for {offer.monthly} a month
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="-mr-1 -mt-1 rounded-md p-2 text-muted hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span aria-hidden="true" className="block h-4 w-4 text-lg leading-4">×</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-background p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">This course</p>
              <p className="text-2xl font-bold">{offer.coursePrice}</p>
              <p className="text-xs text-muted">once, for {offer.courseTitle} only</p>
            </div>
            <div className="flex flex-col gap-1 rounded-xl border border-accent/50 bg-accent/10 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent">Premium</p>
              <p className="text-2xl font-bold">
                {offer.monthly}
                <span className="text-sm font-medium text-muted"> / month</span>
              </p>
              <p className="text-xs text-muted">
                {count}, this one included · or {offer.yearly} a year
              </p>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium">Premium also includes</p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {PERKS.map((perk) => (
                <li key={perk} className="flex items-start gap-2 text-sm text-muted">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {perk}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={buyAnyway}
              className="min-h-11 rounded-lg border border-border px-4 text-sm font-medium text-foreground hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Buy just this course
            </button>
            <Link
              href={offer.href}
              className="flex min-h-11 items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
            >
              Get Premium
            </Link>
          </div>
        </div>
      </dialog>
    </div>
  );
}
