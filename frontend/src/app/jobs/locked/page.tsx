import type { Metadata } from "next";
import Link from "next/link";

import { pageMetadata } from "@/lib/seo";
import { BriefcaseIcon, CheckCircleIcon, SendIcon, TrophyIcon, UsersIcon } from "@/components/ui/icons";

export const metadata: Metadata = pageMetadata({
  title: "Job Opportunities — Premium Perk",
  description:
    "Unlock exclusive job opportunities from hiring partners with a WebMagic Informatica Premium subscription.",
  path: "/jobs/locked",
});

const PERKS = [
  { icon: <BriefcaseIcon />, label: "Curated openings from our hiring partners" },
  { icon: <UsersIcon />, label: "A profile recruiters can discover when they reach out to us" },
  { icon: <SendIcon />, label: "Apply directly — no extra platform or middleman" },
];

export default function JobsLockedPage() {
  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-6 py-20 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
          <TrophyIcon className="h-7 w-7" />
        </span>
        <div className="flex flex-col gap-2">
          <span className="flex w-fit items-center gap-1.5 self-center rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            Premium perk
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Job Opportunities is a Premium perk
          </h1>
          <p className="mx-auto max-w-md text-muted">
            Browse exclusive job listings and let recruiters discover your profile once you&apos;re
            on the Premium plan.
          </p>
        </div>

        <ul className="flex w-full flex-col gap-3 rounded-2xl border border-border bg-surface p-5 text-left shadow-sm">
          {PERKS.map((perk) => (
            <li key={perk.label} className="flex items-center gap-3 text-sm text-foreground">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                {perk.icon}
              </span>
              {perk.label}
            </li>
          ))}
        </ul>

        <div className="flex flex-col items-center gap-2">
          <Link
            href="/pricing"
            className="rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
          >
            View Premium plan
          </Link>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <CheckCircleIcon className="h-3.5 w-3.5 text-accent" />
            Cancel anytime
          </p>
        </div>
      </div>
    </main>
  );
}
