import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { pageMetadata } from "@/lib/seo";
import { SubscribeButton } from "@/components/checkout/subscribe-button";
import { StartTrialButton } from "@/components/checkout/start-trial-button";
import { SubscriptionPlanDefinition } from "@/lib/types";
import {
  ChevronRightIcon,
  RouteIcon,
  ShieldCheckIcon,
  SparkleIcon,
  TrophyIcon,
} from "@/components/ui/icons";
import { isSubscriptionActive, isSubscriptionPending } from "@/lib/subscription";
import { getMySubscriptionAction } from "./actions";
import { requireSubscriptions } from "@/lib/site-features";

const PLAN_LABELS: Record<string, string> = {
  TRIAL: "Trial",
  STANDARD: "Standard",
  PREMIUM: "Premium",
};

const PLAN_PRESENTATION: Record<
  string,
  {
    tagline: string;
    icon: React.ReactNode;
    iconBox: string;
    nameColor: string;
    badgeBg: string;
    buttonClassName: string;
  }
> = {
  TRIAL: {
    tagline: "Try it out, no card required",
    icon: <SparkleIcon className="h-6 w-6" />,
    iconBox: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    nameColor: "text-emerald-600 dark:text-emerald-400",
    badgeBg: "bg-emerald-500",
    buttonClassName:
      "border-2 border-emerald-500 bg-transparent text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400",
  },
  STANDARD: {
    tagline: "For consistent, self-paced learning",
    icon: <RouteIcon className="h-6 w-6" />,
    iconBox: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    nameColor: "text-sky-600 dark:text-sky-400",
    badgeBg: "bg-sky-500",
    buttonClassName:
      "border-2 border-sky-500 bg-transparent text-sky-600 hover:bg-sky-500/10 dark:text-sky-400",
  },
  PREMIUM: {
    tagline: "For learners who want extra support",
    icon: <TrophyIcon className="h-6 w-6" />,
    iconBox: "bg-accent/10 text-accent",
    nameColor: "text-accent",
    badgeBg: "bg-accent",
    buttonClassName: "bg-accent text-accent-foreground hover:bg-accent-hover",
  },
};

function CheckBadge({ badgeBg }: { badgeBg: string }) {
  return (
    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${badgeBg}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" className="h-3 w-3">
        <path d="m5 12.5 4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function MoreWaysCard({
  image,
  imageWidth,
  imageHeight,
  title,
  description,
  bullets,
  href,
  linkLabel,
}: {
  image: string;
  imageWidth: number;
  imageHeight: number;
  title: string;
  description: string;
  bullets: string[];
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex gap-5 rounded-2xl border border-border bg-surface p-6">
      <div className="flex flex-1 flex-col gap-4">
        <div>
          <h3 className="font-semibold text-foreground">{title}</h3>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
        <ul className="flex flex-col gap-2 text-sm text-muted">
          {bullets.map((bullet) => (
            <li key={bullet} className="flex items-center gap-2">
              <CheckBadge badgeBg="bg-accent" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
        <Link
          href={href}
          className="mt-auto flex w-fit items-center gap-1 rounded-full border border-accent px-4 py-2 text-sm font-medium text-accent transition-colors hover:bg-accent/10"
        >
          {linkLabel}
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="flex max-w-40 shrink-0 items-end justify-center">
        <Image
          src={image}
          alt=""
          width={imageWidth}
          height={imageHeight}
          className="h-24 w-auto select-none"
        />
      </div>
    </div>
  );
}

export const metadata: Metadata = pageMetadata({
  title: "Pricing & Subscription Plans",
  description:
    "Compare WebMagic Informatica's Standard and Premium subscription plans for full access to live courses, classrooms, certifications, and career support.",
  path: "/pricing",
});

export default async function PricingPage() {
  await requireSubscriptions();
  const [session, plans] = await Promise.all([
    getOptionalSession(),
    apiFetch<SubscriptionPlanDefinition[]>("/api/subscription-plans"),
  ]);
  const canSubscribe = !session || session.role === "STUDENT" || session.role === "ADMIN";
  const subscription =
    session && canSubscribe ? await getMySubscriptionAction() : null;
  // Pending (incl. CREATED, unpaid) blocks starting a second checkout;
  // active-only is what we tell the user they're "currently on".
  const hasPendingSubscription = isSubscriptionPending(subscription);
  const hasActiveSubscription = isSubscriptionActive(subscription);

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-3 px-6 py-14 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Choose the plan that&apos;s right for you
          </h1>
          <p className="max-w-xl text-muted">
            Unlimited access to the full course catalog, billed monthly — cancel anytime.
          </p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 py-12">
        {hasActiveSubscription && subscription && (
          <p className="-mb-8 rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-center text-sm text-foreground">
            You&apos;re currently on the {PLAN_LABELS[subscription.plan] ?? subscription.plan} plan.
          </p>
        )}
        {!hasActiveSubscription && hasPendingSubscription && subscription && (
          <p className="-mb-8 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-center text-sm text-foreground">
            You have a {PLAN_LABELS[subscription.plan] ?? subscription.plan} checkout in progress that
            hasn&apos;t been paid yet. Complete or cancel it from{" "}
            <a href="/student/profile" className="font-medium text-accent hover:underline">
              your profile
            </a>{" "}
            before starting a new one.
          </p>
        )}

        <div className="grid grid-cols-1 gap-6 pt-3 sm:grid-cols-3">
          {plans.map((planCopy) => {
            const highlight = planCopy.plan === "PREMIUM";
            const isTrial = planCopy.plan === "TRIAL";
            const presentation = PLAN_PRESENTATION[planCopy.plan];
            return (
              <div
                key={planCopy.plan}
                className={`relative flex flex-col gap-5 rounded-2xl border bg-surface p-6 ${
                  highlight ? "border-accent shadow-lg sm:-translate-y-2" : "border-border"
                }`}
              >
                {highlight && (
                  <span className="absolute -top-3 left-1/2 w-fit -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-xs font-semibold whitespace-nowrap text-accent-foreground">
                    Most popular
                  </span>
                )}

                <div className="flex items-center gap-3">
                  {presentation && (
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${presentation.iconBox}`}
                    >
                      {presentation.icon}
                    </span>
                  )}
                  <div>
                    <h2 className={`text-lg font-semibold ${presentation?.nameColor ?? "text-foreground"}`}>
                      {planCopy.name}
                    </h2>
                    {presentation && <p className="text-xs text-muted">{presentation.tagline}</p>}
                  </div>
                </div>

                <p className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-foreground">
                    {isTrial ? "Free" : `₹${planCopy.price}`}
                  </span>
                  {!isTrial && <span className="text-sm text-muted">/ month</span>}
                </p>

                <div className="h-px bg-border" />

                <ul className="flex flex-1 flex-col gap-3 text-sm text-muted">
                  {planCopy.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2.5">
                      <CheckBadge badgeBg={presentation?.badgeBg ?? "bg-accent"} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {isTrial ? (
                  <StartTrialButton
                    isLoggedIn={!!session}
                    disabled={hasPendingSubscription || !canSubscribe}
                    colorClassName={presentation?.buttonClassName}
                  />
                ) : (
                  <SubscribeButton
                    plan={planCopy.plan}
                    planLabel={planCopy.name}
                    isLoggedIn={!!session}
                    disabled={hasPendingSubscription || !canSubscribe}
                    colorClassName={presentation?.buttonClassName}
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4 text-sm font-medium text-muted">
            <div className="h-px flex-1 bg-border" />
            More ways to learn
            <div className="h-px flex-1 bg-border" />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <MoreWaysCard
              image="/pricing/buy-course.png"
              imageWidth={600}
              imageHeight={600}
              title="Buy an individual course"
              description="Not ready for a subscription? Purchase any course on its own and learn at your own pace."
              bullets={["One-time payment", "Lifetime access to the course", "Certificate of completion"]}
              href="/courses"
              linkLabel="Explore courses"
            />
            <MoreWaysCard
              image="/pricing/live-training.png"
              imageWidth={600}
              imageHeight={400}
              title="Live training & demo lectures"
              description="Join instructor-led live sessions, interact in real time, and get personalized guidance."
              bullets={["Live sessions with experts", "Real-time doubt solving", "Hands-on projects & workshops"]}
              href="/events"
              linkLabel="View live training"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 border-t border-border pt-10 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
              <TrophyIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-foreground">Certificate</p>
              <p className="text-sm text-muted">Earn industry-recognized certificates</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
              <ShieldCheckIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-foreground">Secure Payments</p>
              <p className="text-sm text-muted">Safe & secure transactions via Razorpay</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
              <SparkleIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-foreground">Cancel Anytime</p>
              <p className="text-sm text-muted">No lock-in on monthly plans</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
