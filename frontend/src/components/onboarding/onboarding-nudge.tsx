import Link from "next/link";

import { ProfileExtrasCard } from "@/components/onboarding/profile-extras-card";
import { apiFetch } from "@/lib/api-client";

type Status = {
  enabled: boolean;
  active: boolean;
  is_admin: boolean;
  onboarding_completed: boolean;
  onboarding_extras_needed?: boolean;
};

/** Shown to Premium members who haven't finished onboarding (skipping still
 * shows it, more quietly), so the AI features get what they need. Members
 * who finished it before the P4-01 questions existed see the one-time
 * "Complete your profile" card instead (dashboard only: Career home shows it
 * itself, Jobs for you passes showExtras={false}). */
export async function OnboardingNudge({ showExtras = true }: { showExtras?: boolean }) {
  const status = await apiFetch<Status>("/api/premium").catch(() => null);
  if (!status || !status.enabled || !status.active || status.is_admin) return null;
  if (status.onboarding_completed) return showExtras && status.onboarding_extras_needed ? <ProfileExtrasCard /> : null;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-accent/50 bg-accent/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold text-foreground">Finish setting up Premium Career</p>
        <p className="text-sm text-muted">
          Tell us your target role and add your CV (a few minutes) so job matches, CV tailoring and the AI coach fit you.
        </p>
      </div>
      <Link
        href="/student/onboarding"
        className="shrink-0 rounded-lg bg-accent px-4 py-2 text-center text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
      >
        Set up now
      </Link>
    </div>
  );
}
