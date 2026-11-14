import Link from "next/link";

import { PhoneIcon } from "@/components/ui/icons";
import { getSiteFeatures } from "@/lib/site-features";

// Both components render nothing while live training (advisor calls) is
// switched off in Admin > Site features, so every page using them follows.

export async function TalkToAdvisorButton({
  variant = "light",
  fullWidth = false,
}: {
  variant?: "light" | "onGradient";
  fullWidth?: boolean;
}) {
  if (!(await getSiteFeatures()).live_training_enabled) return null;
  return (
    <Link
      href="/talk-to-advisor"
      className={[
        "group inline-flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-5 text-sm font-semibold",
        fullWidth ? "w-full justify-center" : "w-fit",
        variant === "light"
          ? "border border-border bg-surface text-foreground shadow-sm transition-colors hover:border-accent hover:text-accent"
          : "bg-white text-slate-900 shadow-md transition-transform hover:-translate-y-0.5",
      ].join(" ")}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform group-hover:scale-105">
        <PhoneIcon className="h-3.5 w-3.5" />
      </span>
      Talk to an Advisor
    </Link>
  );
}

export async function TalkToAdvisorCard({
  learnersCount,
  variant = "card",
}: {
  learnersCount?: number | null;
  variant?: "card" | "inline";
}) {
  if (!(await getSiteFeatures()).live_training_enabled) return null;
  return (
    <div
      className={
        variant === "card"
          ? "flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm"
          : "flex flex-col gap-3 border-t border-border pt-4"
      }
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
          <PhoneIcon className="h-5 w-5" />
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold text-foreground">Not sure where to start?</p>
          <p className="text-xs text-muted">Get free, personalized guidance from a training advisor.</p>
        </div>
      </div>

      {learnersCount != null && learnersCount > 0 && (
        <p className="text-xs text-muted">
          Trusted by <span className="font-semibold text-foreground">{learnersCount.toLocaleString()}+</span>{" "}
          learners trained so far.
        </p>
      )}

      <TalkToAdvisorButton fullWidth />
    </div>
  );
}
