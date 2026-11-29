import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { loginHref } from "@/lib/next-path";
import { pageMetadata } from "@/lib/seo";
import { PremiumCheckout } from "@/components/premium/premium-checkout";
import { CheckCircleIcon } from "@/components/ui/icons";

type PremiumStatus = {
  enabled: boolean;
  monthly_price: string;
  yearly_price: string;
  active: boolean;
  active_until: string | null;
  is_admin: boolean;
  onboarding_completed: boolean;
};

export const metadata: Metadata = pageMetadata({
  title: "Premium Career",
  description:
    "Go from course to job: every certification mock test, an AI course assistant, and career tools for job matching, CV building and interview prep.",
  path: "/premium",
});

// What Premium includes. "soon" items are shown honestly as coming soon
// until each launches.
const FEATURES: { title: string; text: string; soon?: boolean }[] = [
  { title: "Every certification mock test", text: "Full-length, timed practice exams with explanations for AWS, Azure, Google Cloud and more." },
  { title: "AI course assistant", text: "Ask questions inside any course and get answers from its own lessons, with links to the source." },
  { title: "Jobs matched to your skills", text: "See roles that fit what you've completed, your match score, and the course that closes each gap." },
  { title: "CV builder and AI tailoring", text: "Upload your CV or build one from your verified skills, pick a theme, download it as PDF and tailor it to each job with AI." },
  { title: "Interview prep per role", text: "AI mock interviews with feedback for the exact role you're applying to.", soon: true },
  { title: "Application tracker and job alerts", text: "Track every application and get new matching jobs every week.", soon: true },
];

export default async function PremiumPage() {
  const [status, session] = await Promise.all([apiFetch<PremiumStatus>("/api/premium"), getOptionalSession()]);
  // Hidden until launch (admins can preview).
  if (!status.enabled && !status.is_admin) notFound();

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_380px] lg:py-14">
        <div className="flex flex-col gap-6">
          <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
            Premium Career
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">From course to job, in one place.</h1>
          <p className="max-w-2xl text-lg text-muted">
            Courses stay free. Premium adds what gets you hired: exam-ready practice, an AI tutor inside every course,
            and career tools built around your verified skills.
          </p>
          {!status.enabled && (
            <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-foreground">
              Admin preview: Premium is switched off in Site Features, so learners can&apos;t see this page yet.
            </p>
          )}
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
                <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                    {f.title}
                    {f.soon && (
                      <span className="rounded-full bg-background px-2 py-0.5 text-[11px] font-medium text-muted">Coming soon</span>
                    )}
                  </p>
                  <p className="text-sm text-muted">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <aside className="flex h-fit flex-col gap-4 rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-20">
          {status.active && !status.is_admin && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircleIcon className="h-5 w-5" />
              Premium until{" "}
              {status.active_until ? new Date(status.active_until).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—"}
            </div>
          )}
          {session ? (
            <PremiumCheckout monthly={status.monthly_price} yearly={status.yearly_price} active={status.active} />
          ) : (
            <Link
              href={loginHref("/premium")}
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-base font-semibold text-accent-foreground hover:bg-accent-hover"
            >
              Log in to get Premium
            </Link>
          )}
          {status.active && !status.is_admin && !status.onboarding_completed && (
            <Link
              href="/student/onboarding"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-accent px-5 text-sm font-semibold text-accent hover:bg-accent/10"
            >
              Finish setting up Premium →
            </Link>
          )}
          {status.active && (
            <Link href="/mock-tests" className="text-center text-sm font-semibold text-accent hover:text-accent-hover">
              Go to your mock tests →
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}
