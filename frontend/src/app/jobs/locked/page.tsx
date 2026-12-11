import type { Metadata } from "next";
import { requireStoreOpenOrMember } from "@/lib/site-features";
import Link from "next/link";

import { pageMetadata } from "@/lib/seo";
import { getPremiumStatus, rupees, shouldUpsell } from "@/lib/premium-status";
import { TrophyIcon } from "@/components/ui/icons";
import { UpgradeNudge } from "@/components/premium/upgrade-nudge";

export const metadata: Metadata = pageMetadata({
  title: "Job Opportunities — Premium Perk",
  description:
    "Unlock jobs from companies' own career pages, matched to your skills, with a WebMagic Informatica Premium subscription.",
  path: "/jobs/locked",
});

const PERKS = [
  "Openings from companies' own career pages, checked by our team",
  "A profile recruiters can discover when they reach out to us",
  "Apply directly — no extra platform or middleman",
];

export default async function JobsLockedPage() {
  await requireStoreOpenOrMember(); // P6-26
  const premium = await getPremiumStatus();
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

        {premium && shouldUpsell(premium) ? (
          <div className="w-full text-left">
            <UpgradeNudge
              title="Unlock Job Opportunities with Premium"
              perks={PERKS}
              price={`${rupees(premium.monthly_price)} / 30 days`}
              from="jobs-locked"
            />
          </div>
        ) : premium?.active ? (
          <Link
            href="/jobs"
            className="inline-flex min-h-11 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
          >
            Browse jobs
          </Link>
        ) : (
          <Link
            href="/courses"
            className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-5 text-sm font-semibold text-foreground hover:bg-background"
          >
            Browse courses
          </Link>
        )}
      </div>
    </main>
  );
}
