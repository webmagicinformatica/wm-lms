"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { LogoutButton } from "@/components/logout-button";
import { ChevronDownIcon, SparkleIcon, UserIcon } from "@/components/ui/icons";

/** The visitor's Premium state, as the header loads it from `GET /api/premium`. */
export type ProfileMenuPlan = {
  /** Premium is switched on for the site. */
  enabled: boolean;
  /** The visitor has an active Premium pass. */
  active: boolean;
  /** ISO date the pass runs until (null when unknown or not active). */
  activeUntil: string | null;
  /** Display price, e.g. "₹499/month" (premiumPrice). */
  price: string;
};

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
const ROW = `block rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-background hover:text-foreground ${FOCUS}`;

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function PlanRow({ plan, onNavigate }: { plan: ProfileMenuPlan; onNavigate: () => void }) {
  if (plan.active) {
    const until = plan.activeUntil ? formatDate(plan.activeUntil) : null;
    return (
      <Link
        href="/student/career"
        onClick={onNavigate}
        className={`mb-1 flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2.5 text-sm transition-colors hover:bg-accent/20 ${FOCUS}`}
      >
        <SparkleIcon className="h-4 w-4 shrink-0 text-accent" />
        <span className="min-w-0">
          <span className="font-semibold text-foreground">Premium</span>
          {until && <span className="text-muted"> &middot; until {until}</span>}
        </span>
      </Link>
    );
  }
  return (
    <div className="mb-1 flex flex-col gap-2 rounded-lg border border-border bg-background p-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted">Free plan</span>
      <Link
        href="/premium?from=profile-menu"
        onClick={onNavigate}
        className={`inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover ${FOCUS}`}
      >
        <SparkleIcon className="h-4 w-4" />
        Upgrade to Premium
      </Link>
      {plan.price && <span className="text-center text-xs text-muted">{plan.price}</span>}
    </div>
  );
}

export function ProfileMenu({
  name,
  dashboardHref,
  isStudent = false,
  plan,
  securityHref,
}: {
  name: string;
  dashboardHref: string;
  /** Staff only: their Security page (two-step sign-in). */
  securityHref?: string;
  /** Adds the learner links (My Learning, Rewards, Refer a friend, Profile). */
  isStudent?: boolean;
  /** Plan row at the top of the menu; shown only when `plan.enabled`. Omit for admins. */
  plan?: ProfileMenuPlan | null;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Listen only while the menu is open.
    if (!open) return;
    function onClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={ref} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        className="flex items-center gap-2 rounded-full px-1 py-1.5 text-sm text-foreground transition-colors hover:bg-background sm:px-2"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/15 text-accent">
          <UserIcon className="h-4 w-4" />
        </span>
        {/* Name with the plan in small text under it (owner: no separate Free pill). */}
        <span className="hidden min-w-0 flex-col items-start text-left leading-tight xl:flex">
          <span className="max-w-[8rem] truncate font-medium">{name}</span>
          {plan?.enabled && (
            <span
              className={`text-[11px] font-semibold ${plan.active ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400"}`}
            >
              {plan.active ? "Premium" : "Free"}
            </span>
          )}
        </span>
        <ChevronDownIcon className={`hidden h-3.5 w-3.5 text-muted transition-transform sm:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-1.5 shadow-lg">
          <span className="block truncate px-3 py-1.5 text-sm font-semibold text-foreground xl:hidden">{name}</span>
          {plan?.enabled && <PlanRow plan={plan} onNavigate={close} />}
          <Link href={dashboardHref} onClick={close} className={ROW}>
            Dashboard
          </Link>
          {securityHref && (
            <Link href={securityHref} onClick={close} className={ROW}>
              Security
            </Link>
          )}
          {isStudent && (
            <>
              <Link href="/student/my-courses" onClick={close} className={ROW}>
                My Learning
              </Link>
              <Link href="/student/milestones" onClick={close} className={ROW}>
                Rewards
              </Link>
              <Link href="/student/referrals" onClick={close} className={ROW}>
                Refer a friend
              </Link>
              <Link href="/student/profile" onClick={close} className={ROW}>
                Profile
              </Link>
            </>
          )}
          <div className="my-1 border-t border-border" role="presentation" />
          <LogoutButton className="block w-full rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-background hover:text-foreground" />
        </div>
      )}
    </div>
  );
}
