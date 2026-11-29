import type { Metadata } from "next";

import { apiFetch } from "@/lib/api-client";
import { AdvisorSlotPublic } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import { getHomepageSettings } from "@/lib/homepage-settings";
import { TalkToAdvisorForm } from "@/components/talk-to-advisor-form";
import { GraduationCapIcon, MailIcon, PhoneIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { requireLiveTraining } from "@/lib/site-features";

export const metadata: Metadata = pageMetadata({
  title: "Talk to an Advisor",
  description:
    "Book a free call with a WebMagic Informatica advisor to find the right course or career track for your goals.",
  path: "/talk-to-advisor",
});

const highlightsFor = (learners: string) => [
  {
    icon: <PhoneIcon className="h-5 w-5" />,
    title: "Free, No-Obligation Call",
    description: "A quick chat about your goals and the right course fit -- no pressure, no cost.",
  },
  {
    icon: <GraduationCapIcon className="h-5 w-5" />,
    title: "Expert Guidance",
    description: "Talk to an admissions advisor who knows our full catalog inside out.",
  },
  {
    icon: <ShieldCheckIcon className="h-5 w-5" />,
    title: "Trusted by Learners",
    description: `Helped ${learners} learners pick the right path and get started.`,
  },
];

export default async function TalkToAdvisorPage() {
  await requireLiveTraining();
  // Learner count: Admin > Website & SEO > Homepage (P5-01).
  const HIGHLIGHTS = highlightsFor((await getHomepageSettings()).learner_count);
  const slots = await apiFetch<AdvisorSlotPublic[]>("/api/public/advisor-slots");

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-4 px-6 py-14 text-center">
          <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent">
            Talk to an Advisor
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Not sure which course is right for you?
          </h1>
          <p className="max-w-2xl text-muted">
            Pick a date and time below and one of our admissions advisors will call you to talk
            through your goals, budget, and the best course or classroom to get you started.
          </p>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-6 py-14 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TalkToAdvisorForm slots={slots} />
        </div>

        <aside className="flex flex-col gap-6">
          <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-foreground">Why book a call?</h2>
            {HIGHLIGHTS.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                  {item.icon}
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="text-xs text-muted">{item.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-foreground">Prefer to reach out directly?</h2>
            <a
              href="mailto:info@webmagicinformatica.com"
              className="flex items-center gap-2.5 text-sm text-muted transition-colors hover:text-accent"
            >
              <MailIcon className="h-4 w-4 shrink-0" />
              info@webmagicinformatica.com
            </a>
            <a
              href="tel:+917021479126"
              className="flex items-center gap-2.5 text-sm text-muted transition-colors hover:text-accent"
            >
              <PhoneIcon className="h-4 w-4 shrink-0" />
              +91 70214 79126
            </a>
          </div>
        </aside>
      </div>
    </main>
  );
}
