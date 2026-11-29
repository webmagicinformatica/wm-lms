import Link from "next/link";

import { BookOpenIcon, ChevronRightIcon, QuizIcon, RouteIcon } from "@/components/ui/icons";

import { BTN_PRIMARY, CARD, FOCUS } from "./ui";

const STEPS = [
  {
    icon: BookOpenIcon,
    title: "Pick your first course",
    text: "Self-paced video lessons with hands-on labs.",
    href: "/courses",
    tone: "bg-accent/15 text-foreground",
  },
  {
    icon: RouteIcon,
    title: "Follow a career track",
    text: "A step-by-step route to a job-ready skill set.",
    href: "/career-tracks",
    tone: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  },
  {
    icon: QuizIcon,
    title: "Try a mock test",
    text: "See where you stand before a certification exam.",
    href: "/mock-tests",
    tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  },
];

/** Hero for a brand-new learner with no courses yet. */
export function WelcomeCard({ firstName }: { firstName: string }) {
  return (
    <section aria-labelledby="welcome-heading" className={`${CARD} relative flex flex-col gap-5 overflow-hidden p-5 sm:p-6`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-accent/20 blur-3xl dark:bg-accent/10"
      />
      <div className="relative flex flex-col gap-1.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
          Welcome aboard
        </span>
        <h2 id="welcome-heading" className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Let&apos;s get you started, {firstName}
        </h2>
        <p className="max-w-xl text-sm text-muted">
          Three quick ways to begin. Your progress, streak and rewards show up here as soon as you finish your first lesson.
        </p>
      </div>
      <ol className="relative grid gap-3 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.href} className="min-w-0">
            <Link
              href={step.href}
              className={`group flex h-full items-start gap-3 rounded-xl border border-border bg-surface/80 p-4 transition-colors hover:border-accent/70 md:flex-col ${FOCUS}`}
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${step.tone}`}>
                <step.icon className="h-5 w-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-xs font-semibold text-muted">Step {i + 1}</span>
                <span className="text-sm font-semibold text-foreground">{step.title}</span>
                <span className="text-xs text-muted">{step.text}</span>
              </span>
              <ChevronRightIcon className="mt-3 h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 md:hidden" />
            </Link>
          </li>
        ))}
      </ol>
      <div className="relative">
        <Link href="/courses" className={BTN_PRIMARY}>
          <BookOpenIcon className="h-4 w-4" />
          Browse courses
        </Link>
      </div>
    </section>
  );
}
