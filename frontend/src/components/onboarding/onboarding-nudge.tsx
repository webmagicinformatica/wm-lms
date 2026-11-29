import Link from "next/link";

import { apiFetch } from "@/lib/api-client";

type Status = { enabled: boolean; active: boolean; is_admin: boolean; onboarding_completed: boolean };

/** Shown to Premium members who haven't finished onboarding (skipping still
 * shows it, more quietly), so the AI features get what they need. */
export async function OnboardingNudge() {
  const status = await apiFetch<Status>("/api/premium").catch(() => null);
  if (!status || !status.enabled || !status.active || status.is_admin || status.onboarding_completed) return null;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-accent/50 bg-accent/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold text-foreground">Finish setting up Premium Career</p>
        <p className="text-sm text-muted">
          Tell us your target role and add your CV (about 3 minutes) so job matches, CV tailoring and the AI coach fit you.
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
