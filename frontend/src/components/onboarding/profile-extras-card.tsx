"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { dismissExtrasAction } from "@/app/student/onboarding/actions";
import { CloseIcon, SparkleIcon } from "@/components/ui/icons";

/** One-time card (P4-01) for members who finished onboarding before pay,
 * skills, education and job-alert questions were added. Goes away for good
 * when they fill any of them or press "Not now". */
export function ProfileExtrasCard() {
  const [hidden, setHidden] = useState(false);
  const [pending, start] = useTransition();
  if (hidden) return null;
  return (
    <section
      aria-labelledby="profile-extras-heading"
      className="relative flex flex-col gap-3 rounded-2xl border border-accent/50 bg-accent/5 p-4 pr-12 sm:flex-row sm:items-center sm:justify-between sm:p-5 sm:pr-14"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span aria-hidden="true" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <SparkleIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h2 id="profile-extras-heading" className="font-semibold text-foreground">
            Complete your profile
          </h2>
          <p className="text-sm text-muted">
            Four short, optional steps (about 2 minutes): pay and notice period, how strong you are in each skill, education, and job
            alerts.
            We use them to rank your jobs and pick what to practise.
          </p>
        </div>
      </div>
      <Link
        href="/student/onboarding?extras=1"
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
      >
        Complete profile
      </Link>
      <button
        type="button"
        aria-label="Not now: hide this card"
        title="Not now"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await dismissExtrasAction();
            if (r.ok) setHidden(true);
          })
        }
        className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground disabled:opacity-50"
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    </section>
  );
}
